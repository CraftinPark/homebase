import type { Page } from '../pages';

export const TILE = 16;
export const COLS = 16;
export const ROWS = 12;
export const WALL_ROWS = 3;
export const ROOM_W = COLS * TILE;
export const ROOM_H = ROWS * TILE;

export type Dir = 'up' | 'down' | 'left' | 'right';
export const DIRS: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const DIR_NAMES = Object.keys(DIRS) as Dir[];

export type ThingName = 'shelf' | 'desk' | 'lamp' | 'bed' | 'scale' | 'dumbbell' | 'plant';

// Furniture on floor tiles. `reach` is how many tiles above its footprint a tap still counts.
export interface Thing {
  name: ThingName;
  col: number;
  row: number;
  w: number;
  h: number;
  reach: number;
  opens?: Page;
}

export const THINGS: Thing[] = [
  { name: 'shelf', col: 1, row: 3, w: 3, h: 1, reach: 2, opens: 'books' },
  { name: 'desk', col: 8, row: 3, w: 3, h: 1, reach: 1 },
  { name: 'lamp', col: 12, row: 3, w: 1, h: 1, reach: 1 },
  { name: 'bed', col: 13, row: 3, w: 2, h: 3, reach: 0 },
  { name: 'scale', col: 1, row: 8, w: 1, h: 1, reach: 0, opens: 'health' },
  { name: 'dumbbell', col: 1, row: 9, w: 1, h: 1, reach: 0, opens: 'health' },
  { name: 'plant', col: 14, row: 10, w: 1, h: 1, reach: 0 },
];

export const thingAt = (c: number, r: number, tap = false) =>
  THINGS.find(o => c >= o.col && c < o.col + o.w && r >= o.row - (tap ? o.reach : 0) && r < o.row + o.h);

export const walkable = (c: number, r: number) =>
  c >= 0 && c < COLS && r >= WALL_ROWS && r < ROWS && !thingAt(c, r);

// The direction from a tile to a thing right next to it.
export const dirTo = (c: number, r: number, thing: Thing) =>
  DIR_NAMES.find(d => thingAt(c + DIRS[d][0], r + DIRS[d][1]) === thing);

// The shortest way to a tile for which isGoal is true, or null.
export function findPath(col: number, row: number, isGoal: (c: number, r: number) => boolean): Dir[] | null {
  const seen = new Set([`${col},${row}`]);
  const queue: { c: number; r: number; path: Dir[] }[] = [{ c: col, r: row, path: [] }];
  for (const { c, r, path } of queue) {
    if (isGoal(c, r)) return path;
    for (const dir of DIR_NAMES) {
      const nc = c + DIRS[dir][0], nr = r + DIRS[dir][1];
      const key = `${nc},${nr}`;
      if (seen.has(key) || !walkable(nc, nr)) continue;
      seen.add(key);
      queue.push({ c: nc, r: nr, path: [...path, dir] });
    }
  }
  return null;
}
