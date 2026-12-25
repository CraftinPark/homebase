import { paintClock } from './clocks';
import { CLOCK_X, CLOCK_Y, WINDOW_X, WINDOW_Y, type Lights, type Sky } from './light';
import type { RoomBooks } from '../library';
import type { Levels } from '../music';
import { FLOOR_PAINT, WALL_PAINT, type RoomStyle } from './decoration';
import { MAT_PAINT, MAT_W } from './mats';
import { paintHero } from './hero';
import { decor, furniture, type Painter } from './sprites';
import type { HeroView } from './walker';
import { THINGS, TILE, WALL_ROWS, WORLD_H, WORLD_W, type Thing } from './world';

export type { Painter } from './sprites';

export interface Scene {
  hero: HeroView;
  sky: Sky;
  date: Date;
  books: RoomBooks;
  room: RoomStyle;
  music: Levels | null; // what the record player plays, or null when it is off
  lights: Lights; // from lightsAt
  now: number; // milliseconds, for animation
  calm: boolean; // the user prefers less motion
}

export const OUTSIDE = '#0d0b14';
const STILL: Levels = [0.8, 0.6, 0.4]; // instead of moving bars
const WALL_TOP = '#2a2436';
const WALL = WALL_ROWS * TILE;

function paintShell({ rect }: Painter, { wall, floor }: RoomStyle) {
  rect(WALL_TOP, -6, -6, WORLD_W + 12, WORLD_H + 12);
  WALL_PAINT[wall](rect, WORLD_W, WALL);
  FLOOR_PAINT[floor]((color, x, y, w, h) => rect(color, x, WALL + y, w, h), WORLD_W, WORLD_H - WALL);
}

// Paints the whole room without its light, which is in light.ts.
export function paintWorld(p: Painter, { hero, sky, date, books, room, music, lights, now, calm }: Scene) {
  const { rect } = p;
  paintShell(p, room);
  decor.window(rect, WINDOW_X, WINDOW_Y, room.outside, sky, date, calm ? 0 : now);
  paintClock(rect, room.clock, CLOCK_X, CLOCK_Y, date, calm ? 0 : now);
  MAT_PAINT[room.mat]((color, x, y, w, h) => rect(color, (WORLD_W - MAT_W) / 2 + x, 6 * TILE + y, w, h));

  // Farther things first, so that nearer ones cover them.
  const items = THINGS.map(o => ({
    base: (o.row + o.h) * TILE,
    paint: () => furniture[o.name](rect, o.col * TILE, o.row * TILE, { books, lights, music: calm && music ? STILL : music, now: calm ? 0 : now }),
  }));
  items.push({
    base: hero.y + TILE,
    paint: () => {
      rect('rgba(20,16,30,.35)', hero.x + 3, hero.y + 12, 10, 3);
      paintHero(p, { ...hero, now, calm });
    },
  });
  items.sort((a, b) => a.base - b.base).forEach(i => i.paint());
}

// A line around the shape of an object, as strong as `alpha` from 0 to 1. Paint it after the light, so that it is as bright at night.
export function paintOutline({ rect }: Painter, thing: Thing, { hero, books, lights, music, now, calm }: Scene, alpha = 1) {
  const key = (x: number, y: number) => `${x},${y}`;
  const shape = new Map<string, [number, number]>(), inFront = new Set<string>();
  furniture[thing.name]((color, x, y, w, h) => {
    if (color.startsWith('rgba')) return; // shadows and notes are not part of the object
    for (let py = y; py < y + h; py++) for (let px = x; px < x + w; px++) shape.set(key(px, py), [px, py]);
  }, thing.col * TILE, thing.row * TILE, { books, lights, music, now });
  if (hero.y + TILE > (thing.row + thing.h) * TILE) {
    paintHero({
      rect: () => {},
      sprite: (image, x, y, from, to) => {
        for (let row = from; row < to; row++) [...image[row]].forEach((letter, i) => {
          if (letter !== '.') inFront.add(key(Math.round(x) + i, Math.round(y) + row));
        });
      },
    }, { ...hero, now, calm });
  }
  const line = new Map<string, [number, number]>();
  for (const [x, y] of shape.values()) for (const [px, py] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
    const k = key(px, py);
    if (!shape.has(k) && !inFront.has(k)) line.set(k, [px, py]);
  }
  for (const [x, y] of line.values()) rect(`rgba(255,224,138,${alpha})`, x, y, 1, 1);
}
