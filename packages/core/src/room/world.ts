import type { Use } from '../pages';
import { Space, isIn, type Box, type Point } from './space';

export const WORLD_W = 240;
export const WORLD_H = 176;
export const WALL_H = 48; // the back wall is above this, and the floor below

export const START: Point = { x: 120, y: 125 }; // where the hero is at first

export type ThingName =
  | 'shelf' | 'booktable' | 'desk' | 'desklamp' | 'bedlamp' | 'lamp' | 'switch' | 'bed' | 'fridge' | 'music' | 'bowls' | 'board' | 'bible';

// Furniture. It can be anywhere: its picture in sprites.ts starts from (x, y), and the boxes are from there too.
interface Placed {
  name: ThingName; x: number; y: number;
  solid?: Box[]; // where it stands on the floor
  hit: Box; // where the mouse or a finger is on it
  use?: Box; // what to stand next to for using it, when that is not where it stands
  opens?: Use; // what using it opens
}
export interface Thing { name: ThingName; x: number; y: number; solid: Box[]; hit: Box; use: Box; front: number; opens?: Use }

const PLACED: Placed[] = [
  { name: 'shelf', x: 0, y: 48, solid: [{ x: 0, y: 0, w: 48, h: 15 }], hit: { x: 0, y: -32, w: 48, h: 48 }, opens: 'books' },
  { name: 'booktable', x: 48, y: 48, solid: [{ x: 0, y: 0, w: 32, h: 15 }], hit: { x: 0, y: -16, w: 32, h: 32 }, opens: 'books' },
  { name: 'desk', x: 144, y: 48, solid: [{ x: 0, y: 0, w: 48, h: 15 }], hit: { x: 0, y: -14, w: 48, h: 30 }, use: { x: 0, y: 0, w: 32, h: 15 }, opens: 'routines' }, // beside its lamp
  { name: 'desklamp', x: 176, y: 48, hit: { x: 1, y: -24, w: 15, h: 24 }, use: { x: 2, y: 0, w: 14, h: 15 }, opens: 'desklamp' },
  { name: 'lamp', x: 224, y: 112, solid: [{ x: 4, y: 12, w: 8, h: 2 }], hit: { x: 0, y: -28, w: 16, h: 44 }, opens: 'lamp' },
  { name: 'bedlamp', x: 0, y: 80, solid: [{ x: 4, y: 6, w: 13, h: 10 }], hit: { x: 2, y: -6, w: 17, h: 20 }, opens: 'bedlamp' }, // on a nightstand
  { name: 'bed', x: 0, y: 96, solid: [{ x: 0, y: 0, w: 47, h: 30 }], hit: { x: 0, y: -10, w: 48, h: 41 }, opens: 'sleep' },
  // Low, in the corner beyond the bed, with space to walk behind it: the books of the Bible.
  { name: 'bible', x: 0, y: 146, solid: [{ x: 0, y: 0, w: 44, h: 15 }], hit: { x: 0, y: -9, w: 44, h: 25 }, opens: 'faith' },
  // On the wall over the book table. It is used from beside the table, below the window.
  { name: 'board', x: 54, y: 10, hit: { x: -2, y: -2, w: 38, h: 24 }, use: { x: 30, y: 22, w: 12, h: 16 }, opens: 'todos' },
  // On the wall beside the fridge.
  { name: 'switch', x: 224, y: 32, hit: { x: 0, y: -14, w: 16, h: 26 }, use: { x: 3, y: 0, w: 10, h: 16 }, opens: 'ceiling' },
  { name: 'fridge', x: 192, y: 48, solid: [{ x: 3, y: 0, w: 26, h: 15 }], hit: { x: 2, y: -28, w: 28, h: 44 }, opens: 'health' },
  // Deeper than it looks, because it would hide a cat right behind it.
  { name: 'music', x: 208, y: 144, solid: [{ x: 9, y: 6, w: 22, h: 25 }], hit: { x: 8, y: 2, w: 24, h: 30 }, opens: 'music' },
  // For the pets; where they stand is in pets/places.ts.
  { name: 'bowls', x: 224, y: 61, solid: [{ x: 3, y: 7, w: 11, h: 17 }], hit: { x: 2, y: 5, w: 12, h: 21 } },
];

export const THINGS: Thing[] = PLACED.map(({ solid = [], hit, use, ...thing }) => {
  const at = (box: Box): Box => ({ ...box, x: thing.x + box.x, y: thing.y + box.y });
  const used = at(use ?? solid[0]);
  // What stands before its front is painted over it.
  const front = solid.length ? Math.max(...solid.map(box => thing.y + box.y + box.h)) : used.y + used.h;
  return { ...thing, solid: solid.map(at), hit: at(hit), use: used, front };
});
export const thingNamed = (name: ThingName) => THINGS.find(t => t.name === name)!;

export const SPACE = new Space({ x: 0, y: WALL_H, w: WORLD_W, h: WORLD_H - WALL_H }, THINGS.flatMap(t => t.solid));

// The thing under the mouse. A small one is on top of a big one.
export const thingAt = (at: Point): Thing | undefined => THINGS.filter(t => isIn(at, t.hit))
  .reduce<Thing | undefined>((best, t) => (best && best.hit.w * best.hit.h <= t.hit.w * t.hit.h ? best : t), undefined);
