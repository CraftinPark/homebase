import type { Page, View } from '../pages';

export const TILE = 16;
export const WALL_ROWS = 3; // rows 0 to 2 are the back wall, the rest is floor
export const ROWS = 11;
export const COLS = 40;
export const WORLD_W = COLS * TILE;
export const WORLD_H = ROWS * TILE;

export type Dir = 'up' | 'down' | 'left' | 'right';
export const DIRS: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const DIR_NAMES = Object.keys(DIRS) as Dir[];

// One room per page, side by side, with one column of wall between them. `spot` is where you arrive.
export interface Room { page: Page; col: number; w: number; spot: [number, number] }
export const ROOMS: Room[] = [
  { page: 'books', col: 0, w: 12, spot: [8, 7] },
  { page: 'home', col: 13, w: 14, spot: [19, 7] },
  { page: 'health', col: 28, w: 12, spot: [31, 7] },
];
export const DOOR_COLS = [12, 27];
export const DOOR_ROWS = [6, 7];

export type ThingName =
  | 'shelf' | 'fireplace' | 'armchair' | 'sidetable'
  | 'desk' | 'lamp' | 'bed' | 'plant'
  | 'chart' | 'rack' | 'treadmill' | 'bench' | 'scale' | 'kettlebells';

// Furniture on floor tiles. `reach` is how many tiles above its footprint a tap still counts.
// `opens` is what using it opens, and `mark` is how far above its footprint the marker for that floats, in pixels.
export interface Thing {
  name: ThingName; col: number; row: number; w: number; h: number; reach: number; opens?: View; mark?: number;
}

export const THINGS: Thing[] = [
  { name: 'shelf', col: 0, row: 3, w: 3, h: 1, reach: 2, opens: 'shelf', mark: 34 },
  { name: 'shelf', col: 3, row: 3, w: 3, h: 1, reach: 2, opens: 'shelf', mark: 34 },
  { name: 'fireplace', col: 6, row: 3, w: 3, h: 1, reach: 2 },
  { name: 'shelf', col: 9, row: 3, w: 3, h: 1, reach: 2, opens: 'shelf', mark: 34 },
  { name: 'armchair', col: 2, row: 7, w: 2, h: 1, reach: 1 },
  { name: 'sidetable', col: 4, row: 7, w: 1, h: 1, reach: 1 },
  { name: 'plant', col: 0, row: 10, w: 1, h: 1, reach: 0 },

  { name: 'desk', col: 17, row: 3, w: 3, h: 1, reach: 1, opens: 'computer', mark: 32 },
  { name: 'lamp', col: 21, row: 3, w: 1, h: 1, reach: 1 },
  { name: 'bed', col: 24, row: 3, w: 2, h: 3, reach: 0 },
  { name: 'plant', col: 13, row: 3, w: 1, h: 1, reach: 0 },
  { name: 'plant', col: 26, row: 10, w: 1, h: 1, reach: 0 },

  { name: 'chart', col: 29, row: 2, w: 4, h: 1, reach: 2, opens: 'chart', mark: 23 }, // on the wall
  { name: 'rack', col: 28, row: 3, w: 3, h: 1, reach: 0, opens: 'goals', mark: 5 },
  { name: 'treadmill', col: 33, row: 3, w: 2, h: 2, reach: 1 },
  { name: 'bench', col: 37, row: 4, w: 2, h: 2, reach: 0 },
  { name: 'scale', col: 33, row: 6, w: 1, h: 1, reach: 0, opens: 'scale', mark: 8 },
  { name: 'kettlebells', col: 29, row: 10, w: 1, h: 1, reach: 0 },
];

export const roomAt = (c: number) => ROOMS.find(r => c >= r.col && c < r.col + r.w);

export const thingAt = (c: number, r: number, tap = false) =>
  THINGS.find(o => c >= o.col && c < o.col + o.w && r >= o.row - (tap ? o.reach : 0) && r < o.row + o.h);

// The objects to mark in the hero's room: for each view, the nearest object that opens it.
export function usableThings(page: Page, col: number, row: number): Thing[] {
  const nearest = new Map<View, Thing>();
  const distance = (t: Thing) => Math.abs(t.col + (t.w - 1) / 2 - col) + Math.abs(t.row - row);
  for (const t of THINGS) {
    if (!t.opens || roomAt(t.col)?.page !== page) continue;
    const other = nearest.get(t.opens);
    if (!other || distance(t) < distance(other)) nearest.set(t.opens, t);
  }
  return [...nearest.values()];
}

export function walkable(c: number, r: number) {
  if (r < WALL_ROWS || r >= ROWS) return false;
  if (DOOR_COLS.includes(c)) return DOOR_ROWS.includes(r);
  return roomAt(c) !== undefined && !thingAt(c, r);
}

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
