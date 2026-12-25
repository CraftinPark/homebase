import { isLight, type Use } from '../pages';

export const TILE = 16;
export const WALL_ROWS = 3; // rows 0 to 2 are the back wall, the rest is floor
export const ROWS = 11;
export const COLS = 15;
export const WORLD_W = COLS * TILE;
export const WORLD_H = ROWS * TILE;

export type Dir = 'up' | 'down' | 'left' | 'right';
export const DIRS: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const DIR_NAMES = Object.keys(DIRS) as Dir[];

export const START: [number, number] = [7, 7]; // where the hero is at first

export type ThingName =
  | 'shelf' | 'booktable' | 'desk' | 'desklamp' | 'lamp' | 'switch' | 'stringswitch' | 'bed' | 'plant' | 'display' | 'music';

// Furniture on floor tiles. `reach` is how many tiles above its footprint a tap still counts.
// `opens` is what using it opens, and `mark` is how far above its footprint the marker for that floats, in pixels.
export interface Thing {
  name: ThingName; col: number; row: number; w: number; h: number; reach: number; opens?: Use; mark?: number;
}

export const THINGS: Thing[] = [
  { name: 'shelf', col: 0, row: 3, w: 3, h: 1, reach: 2, opens: 'books', mark: 40 },
  { name: 'booktable', col: 3, row: 3, w: 3, h: 1, reach: 1, opens: 'books', mark: 26 },

  { name: 'plant', col: 6, row: 3, w: 1, h: 1, reach: 0 },
  { name: 'desk', col: 8, row: 3, w: 2, h: 1, reach: 1, opens: 'data', mark: 28 }, // drawn a tile wider, under its lamp
  { name: 'desklamp', col: 10, row: 3, w: 1, h: 1, reach: 1, opens: 'desklamp', mark: 26 },
  { name: 'lamp', col: 14, row: 7, w: 1, h: 1, reach: 1, opens: 'lamp', mark: 32 },
  { name: 'bed', col: 0, row: 6, w: 2, h: 3, reach: 0 },
  // On the wall at both sides of the display, and before it here, because they share its tiles.
  { name: 'switch', col: 11, row: 2, w: 1, h: 1, reach: 0, opens: 'ceiling', mark: 10 },
  { name: 'stringswitch', col: 14, row: 2, w: 1, h: 1, reach: 0, opens: 'string', mark: 10 },
  { name: 'display', col: 11, row: 2, w: 4, h: 1, reach: 2, opens: 'health', mark: 28 }, // on the wall
  { name: 'plant', col: 0, row: 10, w: 1, h: 1, reach: 0 },
  // Two tiles deep, because the hero would be hidden right behind it.
  { name: 'music', col: 13, row: 9, w: 2, h: 2, reach: 0, opens: 'music', mark: 11 },
];

export const thingAt = (c: number, r: number, tap = false) =>
  THINGS.find(o => c >= o.col && c < o.col + o.w && r >= o.row - (tap ? o.reach : 0) && r < o.row + o.h);

// The objects to mark: for each use, the nearest object for it. Lights only when the hero is close, to keep the room calm.
export function usableThings(col: number, row: number): Thing[] {
  const nearest = new Map<Use, Thing>();
  const distance = (t: Thing) => Math.abs(t.col + (t.w - 1) / 2 - col) + Math.abs(t.row - row);
  for (const t of THINGS) {
    if (!t.opens || (isLight(t.opens) && distance(t) > 2)) continue;
    const other = nearest.get(t.opens);
    if (!other || distance(t) < distance(other)) nearest.set(t.opens, t);
  }
  return [...nearest.values()];
}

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
