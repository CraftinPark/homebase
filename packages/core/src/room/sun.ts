import type { Body as InSky } from '../astronomy';
import { PANES, WINDOW_Y, type Sky, type SunColors } from './light';
import type { Box } from './space';
import type { Painter, Rect, Sprite } from './sprites';
import { WALL_H, WORLD_H, WORLD_W } from './world';

// Sun or moonlight that comes through the window. Everything here has a place in the room: x, its depth (where it stands on
// the floor, as y) and its height over the floor. Seen from the front, that is at (x, depth - height). What is in the way of
// the light, such as the bars of the window, furniture, the hero or a cat, takes it from all that is behind.

// With each pixel that the light sinks, it comes `forward` pixels into the room and goes `aside` pixels to the right.
export interface Direction { forward: number; aside: number }

const RAD = Math.PI / 180, STEPS = 32;
const WIDEST = 50 * RAD; // where the light goes at sunrise and sunset
const FAINT = 0.3; // so that the light of a low sun still ends in the room
const SHORTEST = 0.2; // more than there would be, or a high summer sun would hardly shine in

function directionOf({ altitude, way }: InSky, south: boolean): Direction {
  const length = 1 / Math.hypot(Math.tan(Math.min(89, Math.max(0, altitude)) * RAD), FAINT) + SHORTEST;
  const angle = (1 - 2 * Math.min(1, Math.max(0, way))) * (south ? -1 : 1) * WIDEST;
  // In small steps, so that it is not all worked out again in every frame.
  const step = (v: number) => Math.round(v * STEPS) / STEPS;
  return { forward: step(length * Math.cos(angle)), aside: step(length * Math.sin(angle)) };
}

// The light goes away from the sun or moon that is seen in the window: to the right in the morning and to the left in the
// evening (the other way in the south), far into the room when it is low, as in winter, and not far when it is high.
export const sunDirection = (sky: Sky) => directionOf(sky.sun.altitude > 0 ? sky.sun : sky.moon, sky.south);

// The glass, as heights over the floor.
const GLASS = PANES.map(({ x, y, w, h }) => ({ left: x, right: x + w, low: WALL_H - y - h, high: WALL_H - y }));
const LOW = Math.min(...GLASS.map(g => g.low)), HIGH = Math.max(...GLASS.map(g => g.high));
const LEFT = Math.min(...GLASS.map(g => g.left)), RIGHT = Math.max(...GLASS.map(g => g.right));

function boxOf(left: number, top: number, right: number, bottom: number): Box {
  const x = Math.max(0, Math.floor(left)), y = Math.max(0, Math.floor(top));
  return { x, y, w: Math.max(1, Math.min(WORLD_W, Math.ceil(right)) - x), h: Math.max(1, Math.min(WORLD_H, Math.ceil(bottom)) - y) };
}
// All that the light can reach, also on someone who stands in it.
export const sunnyBox = ({ forward, aside }: Direction) =>
  boxOf(LEFT + Math.min(0, aside * HIGH), WINDOW_Y, RIGHT + Math.max(0, aside * HIGH), WALL_H + HIGH * forward);
// The middle of the light on the floor, for whoever likes to lie in it.
export function sunnyFloor({ forward, aside }: Direction): Box {
  const middle = (LEFT + RIGHT) / 2 + aside * (LOW + HIGH) / 2, half = (HIGH - LOW) / 4, center = WALL_H + forward * (LOW + HIGH) / 2;
  return boxOf(middle - 14, Math.max(WALL_H + 8, center - half * forward), middle + 14, Math.max(WALL_H + 16, center + half * forward));
}

// A block that stands in the room, from `from` to `to` over the floor.
export interface Block { on: Box; from?: number; to: number }
// Furniture: its blocks, and the pixels of its picture. `front` is as in world.ts.
export interface Furnishing { front: number; blocks: Block[]; pixels: Iterable<[number, number]> }
// Someone in the light: a flat picture that stands at this depth.
export interface Standee { depth: number; paint(p: Painter): void }
interface Body { image: Sprite; x: number; y: number; from: number; to: number; depth: number }
interface Spot { x: number; depth: number; height: number }

function bodiesOf({ depth, paint }: Standee): Body[] {
  const bodies: Body[] = [], rects: Box[] = [];
  paint({
    rect: (color, x, y, w, h) => { if (!color.startsWith('rgba')) rects.push({ x, y, w, h }); },
    sprite: (image, x, y, from, to) => { bodies.push({ image, x, y, from, to, depth }); },
  });
  if (rects.length) {
    const x = Math.min(...rects.map(r => r.x)), y = Math.min(...rects.map(r => r.y));
    const w = Math.max(...rects.map(r => r.x + r.w)) - x, h = Math.max(...rects.map(r => r.y + r.h)) - y;
    const rows = Array.from({ length: h }, () => Array<string>(w).fill('.'));
    for (const r of rects) for (let j = 0; j < r.h; j++) rows[r.y - y + j].fill('o', r.x - x, r.x - x + r.w);
    bodies.push({ image: rows.map(row => row.join('')), x, y, from: 0, to: h, depth });
  }
  return bodies;
}
const heightOf = ({ depth, y }: Body, row: number) => depth - y - row; // of the row's lower edge
const isSolid = ({ image, from, to }: Body, column: number, row: number) => row >= from && row < to && (image[row][column] ?? '.') !== '.';

// Runs of pixels in a row that `test` accepts.
function runs(width: number, test: (column: number) => boolean, use: (start: number, length: number) => void) {
  for (let i = 0; i < width; i++) {
    const start = i;
    while (i < width && test(i)) i++;
    if (i > start) use(start, i - start);
  }
}

// The light at a spot came through the glass, and no block is in its way.
function isReached({ x, depth, height }: Spot, { forward, aside }: Direction, blocks: Block[]) {
  const up = (depth - WALL_H) / forward, x0 = x - up * aside, height0 = height + up; // where it came through the wall
  if (!GLASS.some(g => x0 > g.left && x0 < g.right && height0 > g.low && height0 < g.high)) return false;
  return !blocks.some(({ on, from = 0, to }) => {
    // How far up along the light it enters and leaves the block.
    let start = Math.max(0.01, from - height), end = Math.min(up, to - height);
    const within = (at: number, speed: number, low: number, high: number) => {
      if (speed === 0) {
        if (at <= low || at >= high) end = -1;
        return;
      }
      const a = (at - low) / speed, b = (at - high) / speed;
      start = Math.max(start, Math.min(a, b));
      end = Math.min(end, Math.max(a, b));
    };
    within(depth, forward, on.y, on.y + on.h);
    within(x, aside, on.x, on.x + on.w);
    return end > start;
  });
}
// Someone nearer to the window is in its way.
const isBehind = ({ x, depth, height }: Spot, { forward, aside }: Direction, bodies: Body[]) => bodies.some(o => {
  const up = (depth - o.depth) / forward;
  return up > 0 && isSolid(o, Math.floor(x - up * aside - o.x), Math.floor(o.depth - height - up - o.y));
});

// What of a piece of furniture is seen at a pixel: the top or the front of a block, or else something that stands on it.
function spotAt(x: number, y: number, blocks: Block[]): Spot {
  let best: Spot | null = null;
  for (const { on, from = 0, to } of blocks) {
    if (x < on.x || x >= on.x + on.w) continue;
    const depth = y + to, height = on.y + on.h - y;
    const spot = depth >= on.y && depth < on.y + on.h ? { x, depth, height: to } : height > from && height < to ? { x, depth: on.y + on.h, height } : null;
    if (spot && (!best || spot.depth > best.depth)) best = spot;
  }
  const { on } = blocks[0], depth = on.y + on.h / 2;
  return best ?? { x, depth, height: Math.max(0, depth - y) };
}

type Run = [x: number, y: number, w: number];
interface Piece { front: number; shape: Run[]; lit: { run: Run; spots: Spot[] }[] }
interface Still { direction: Direction; blocks: Block[]; floor: Run[]; pieces: Piece[] }
const stills = new WeakMap<Furnishing[], Still>(); // the room and its preview in Customize can be seen at once

// The light on what doesn't move, worked out again only when the light or the furniture changes.
function stillOf(direction: Direction, furniture: Furnishing[]): Still {
  const last = stills.get(furniture);
  if (last && last.direction.forward === direction.forward && last.direction.aside === direction.aside) return last;
  const blocks = furniture.flatMap(f => f.blocks), box = sunnyBox(direction), floor: Run[] = [];
  for (let y = Math.max(box.y, WALL_H); y < box.y + box.h; y++) {
    runs(box.w, i => isReached({ x: box.x + i + 0.5, depth: y + 0.5, height: 0 }, direction, blocks), (start, length) => floor.push([box.x + start, y, length]));
  }
  const pieces = furniture.map(({ front, blocks: own, pixels }) => {
    const rows = new Map<number, Set<number>>();
    for (const [x, y] of pixels) {
      if (x < box.x || x >= box.x + box.w || y < box.y || y >= box.y + box.h) continue;
      if (!rows.has(y)) rows.set(y, new Set());
      rows.get(y)!.add(x - box.x);
    }
    const piece: Piece = { front, shape: [], lit: [] };
    for (const [y, row] of rows) {
      const spot = (i: number) => spotAt(box.x + i + 0.5, y + 0.5, own);
      runs(box.w, i => row.has(i), (start, length) => piece.shape.push([box.x + start, y, length]));
      runs(box.w, i => row.has(i) && isReached(spot(i), direction, blocks), (start, length) =>
        piece.lit.push({ run: [box.x + start, y, length], spots: Array.from({ length }, (_, i) => spot(start + i)) }));
    }
    return piece;
  }).filter(p => p.shape.length);
  const still = { direction, blocks, floor, pieces };
  stills.set(furniture, still);
  return still;
}

// Fills everything that the light falls on with its color by `light`, and takes it away with `dark`, whose colors don't matter. All
// shadows are taken from the same light, so they become one where they meet. Pass the same `furniture` until it changes.
export function paintSun(light: Rect, dark: Painter, colors: SunColors, direction: Direction, standees: Standee[], furniture: Furnishing[]) {
  const { forward, aside } = direction, { blocks, floor, pieces } = stillOf(direction, furniture);
  for (const [x, y, w] of floor) light(colors.floor, x, y, w, 1);
  const all = standees.map(standee => ({ standee, bodies: bodiesOf(standee) }));
  const bodies = all.flatMap(a => a.bodies);
  // On the floor. In whole pixels from the body, so that a shadow moves as smoothly as who casts it.
  for (const body of bodies) for (let row = body.from; row < body.to; row++) {
    const height = heightOf(body, row);
    if (height < 0) continue;
    const near = Math.round(height * forward), far = Math.round((height + 1) * forward), drift = Math.round((height + 0.5) * aside);
    if (far > near) runs(body.image[row].length, i => isSolid(body, i, row), (start, length) => dark.rect('#000', body.x + start + drift, body.depth + near, length, far - near));
  }

  const paintStandee = (standee: Standee, own: Body[]) => {
    standee.paint(dark);
    if (standee.depth <= WALL_H) return; // on the window sill, where the light is on the other side
    for (const body of own) for (let row = body.from; row < body.to; row++) {
      const lit = [...body.image[row]].map((_, i) => {
        const spot = { x: body.x + i + 0.5, depth: body.depth, height: heightOf(body, row) + 0.5 };
        return isSolid(body, i, row) && isReached(spot, direction, blocks) && !isBehind(spot, direction, bodies);
      });
      // It comes from above, and from a side unless it comes straight in.
      const side = Math.abs(aside) < 0.2 ? 0 : -Math.sign(aside);
      const isEdge = (i: number) => !isSolid(body, i, row - 1) || !isSolid(body, i + side, row);
      for (const edge of [false, true]) {
        runs(lit.length, i => lit[i] && isEdge(i) === edge, (start, length) => light(edge ? colors.edge : colors.body, body.x + start, body.y + row, length, 1));
      }
    }
  };
  const paintPiece = ({ shape, lit }: Piece) => {
    for (const [x, y, w] of shape) dark.rect('#000', x, y, w, 1);
    for (const { run: [x, y, w], spots } of lit) {
      runs(w, i => !isBehind(spots[i], direction, bodies), (start, length) => light(colors.floor, x + start, y, length, 1));
    }
  };
  // The nearest to us last, because they hide what is behind them.
  [
    ...all.map(a => ({ at: a.standee.depth, paint: () => paintStandee(a.standee, a.bodies) })),
    ...pieces.map(p => ({ at: p.front, paint: () => paintPiece(p) })),
  ].sort((a, b) => a.at - b.at).forEach(i => i.paint());
}
