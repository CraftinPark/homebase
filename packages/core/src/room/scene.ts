import { paintClock } from './clocks';
import { CLOCK_X, CLOCK_Y, WINDOW_X, WINDOW_Y, type Lights, type Sky, type SunColors } from './light';
import type { RoomTodos } from './board';
import type { RoomBible } from '../faith';
import type { RoomBooks } from '../library';
import type { Levels } from '../music';
import type { RecordPlayer } from './player';
import { FLOOR_PAINT, WALL_PAINT, type RoomStyle } from './decoration';
import type { Look } from './look';
import { MAT_PAINT, MAT_W } from './mats';
import { BEDSIDE, isOnBed, paintGettingIn, paintInBed } from './bedtime';
import { GIFT, paintGift } from './gift';
import { paintHero } from './hero';
import { CASTERS, paintPerched, paintShadows, paintStanding, shadowSources } from './shadows';
import { paintSun, sunDirection, type Block, type Furnishing } from './sun';
import { decor, furniture, type Painter, type Rect } from './sprites';
import type { Figure } from './pets/pet';
import type { HeroView } from './walker';
import { THINGS, thingNamed, WALL_H as WALL, WORLD_H, WORLD_W, type Thing } from './world';

export type { Painter } from './sprites';

export interface Scene {
  hero: HeroView;
  pets: Figure[];
  sky: Sky;
  date: Date;
  books: RoomBooks;
  todos: RoomTodos;
  bible: RoomBible;
  room: RoomStyle;
  look: Look;
  player: RecordPlayer;
  bedtime: number; // how far going to bed is, in ms, as in bedtime.ts
  lights: Lights; // from lightsAt
  now: number; // milliseconds, for animation
  calm: boolean; // the user prefers less motion
  gift?: { opened: number | null }; // while there is one: for how many milliseconds it has been open
}

export const OUTSIDE = '#100f0e';
const STILL: Levels = [0.8, 0.6, 0.4]; // instead of moving bars
const MAT_Y = 96;
const HOP_FREE = 1000; // a moment when the gift stands still
const WALL_TOP = '#34302c';

function paintShell({ rect }: Painter, { wall, floor }: RoomStyle) {
  rect(WALL_TOP, -6, -6, WORLD_W + 12, WORLD_H + 12);
  WALL_PAINT[wall](rect, WORLD_W, WALL);
  FLOOR_PAINT[floor]((color, x, y, w, h) => rect(color, x, WALL + y, w, h), WORLD_W, WORLD_H - WALL);
}

// Paints the whole room without its light, which is in light.ts.
export function paintWorld(p: Painter, { hero, pets, sky, date, books, todos, bible, room, look, player, bedtime, lights, now, calm, gift }: Scene) {
  const { rect } = p;
  paintShell(p, room);
  MAT_PAINT[room.mat]((color, x, y, w, h) => rect(color, (WORLD_W - MAT_W) / 2 + x, MAT_Y + y, w, h));
  const sources = shadowSources(sky, lights);
  paintShadows(rect, room.clock, sources);
  // Also on the floor, so before all furniture.
  const standing = isOnBed(bedtime) ? [] : [{ x: bedtime ? BEDSIDE.x : hero.x, y: bedtime ? BEDSIDE.y : hero.y, wide: 11, high: 21 }];
  for (const pet of pets) if (pet.shadow && !pet.perched) standing.push(pet.shadow);
  if (gift) standing.push({ x: GIFT.x, y: GIFT.y, wide: 12, high: 9 });
  for (const one of standing) paintStanding(rect, one, room.clock, sources);
  decor.window(rect, WINDOW_X, WINDOW_Y, room.outside, sky, calm ? 0 : now, room.wall);
  paintClock(rect, room.clock, CLOCK_X, CLOCK_Y, date, calm ? 0 : now);

  // Farther things first, so that nearer ones cover them.
  const items = THINGS.map(o => ({
    base: o.front,
    paint: () => furniture[o.name](rect, o.x, o.y, {
      books, todos, bible, lights, room, player: calm && player.power ? { ...player, levels: STILL } : player, now: calm ? 0 : now,
    }),
  }));
  if (gift) items.push({ base: GIFT.y, paint: () => paintGift(rect, calm ? HOP_FREE : now, gift.opened) });
  if (bedtime) {
    const bed = { t: bedtime, look, costume: room.costume, suite: room.bed, now, calm };
    items.push({ base: thingNamed('bed').front + 0.2, paint: () => paintInBed(p, bed) }); // under a cat on the bed
    if (!isOnBed(bedtime)) items.push({ base: BEDSIDE.y, paint: () => paintGettingIn(p, bed) });
  } else items.push({ base: hero.y, paint: () => paintHero(p, { ...hero, look, costume: room.costume, now, calm }) });
  for (const { base, paint, perched, shadow: below } of pets) items.push({
    base,
    paint: () => {
      if (perched && below) paintPerched(rect, below, sources);
      paint(p);
    },
  });
  items.sort((a, b) => a.base - b.base).forEach(i => i.paint());
}

// What of the furniture the light through the window can meet. Its shape is kept until something in the room changes.
const furnished = new WeakMap<RoomStyle, { by: unknown[]; furniture: Furnishing[] }>();
function furnishings(scene: Scene): Furnishing[] {
  const by = [scene.books, scene.bible];
  let known = furnished.get(scene.room);
  if (!known || by.some((v, i) => v !== known!.by[i])) {
    const furniture = THINGS.flatMap(thing => {
      const blocks: Block[] | undefined = CASTERS[thing.name]?.map(b => ({ ...b, on: { ...b.on, x: b.on.x + thing.x, y: b.on.y + thing.y } }))
        ?? (thing.name === 'bedlamp' ? thing.solid.map(on => ({ on, to: 12 })) : thing.name === 'desklamp' ? [{ on: { ...thing.use, h: 1 }, to: 0 }] : undefined);
      return blocks ? [{ front: thing.front, blocks, pixels: [...shapeOf(thing, scene).values()] }] : []; // the rest is on the wall
    });
    furnished.set(scene.room, known = { by, furniture });
  }
  return known.furniture;
}

// The light through the window, on the floor, the furniture and who is in its way. `light` and `dark` are as in sun.ts.
export function paintSunlight(light: Rect, dark: Painter, colors: SunColors, scene: Scene) {
  const { hero, pets, room, look, bedtime, now, calm, sky, gift } = scene;
  const people = bedtime ? [] : [{ depth: hero.y, paint: (p: Painter) => paintHero(p, { ...hero, look, costume: room.costume, now, calm }) }];
  const things = gift ? [{ depth: GIFT.y, paint: (p: Painter) => paintGift(p.rect, calm ? HOP_FREE : now, gift.opened) }] : [];
  const animals = pets.map(pet => ({ depth: Math.max(WALL, pet.base), paint: (p: Painter) => pet.paint(p) }));
  paintSun(light, dark, colors, sunDirection(sky), [...people, ...animals, ...things], furnishings(scene));
}

type Pixels = Map<string, [number, number]>;
const pixelKey = (x: number, y: number) => `${x},${y}`;

// The pixels of an object, without its shadows and steam.
function shapeOf(thing: Thing, { books, todos, bible, lights, room, player, now }: Scene): Pixels {
  const shape: Pixels = new Map();
  furniture[thing.name]((color, x, y, w, h) => {
    if (color.startsWith('rgba')) return;
    for (let py = y; py < y + h; py++) for (let px = x; px < x + w; px++) shape.set(pixelKey(px, py), [px, py]);
  }, thing.x, thing.y, { books, todos, bible, lights, room, player, now });
  return shape;
}

// The middle of an object's top edge, where its name goes.
export function topOf(thing: Thing, scene: Scene) {
  const pixels = [...shapeOf(thing, scene).values()], xs = pixels.map(p => p[0]);
  return { x: (Math.min(...xs) + Math.max(...xs) + 1) / 2, y: Math.min(...pixels.map(p => p[1])) };
}

// A warm tint over an object, as strong as `alpha` from 0 to 1. Paint it after the light, so that it also shows at night.
export function paintTint({ rect }: Painter, thing: Thing, scene: Scene, alpha: number) {
  const { hero, pets, room, look, now, calm } = scene;
  const shape = shapeOf(thing, scene);
  // Not over the hero or a pet in front of it.
  const cutOut: Painter = {
    rect: () => {},
    sprite: (image, x, y, from, to) => {
      for (let row = from; row < to; row++) [...image[row]].forEach((letter, i) => {
        if (letter !== '.') shape.delete(pixelKey(Math.round(x) + i, Math.round(y) + row));
      });
    },
  };
  if (hero.y > thing.front) paintHero(cutOut, { ...hero, look, costume: room.costume, now, calm });
  for (const pet of pets) if (pet.base > thing.front) pet.paint(cutOut);
  for (const [x, y] of shape.values()) rect(`rgba(255,214,120,${alpha})`, x, y, 1, 1);
}
