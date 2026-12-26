import type { Rect } from '../sprites';

type Draw = (r: Rect, x: number, y: number, state: { on: boolean; now: number }) => void; // on: its lamp is on
export interface Suite {
  shelf: Draw; table: Draw; desk: Draw; desklamp: Draw; bedlamp: Draw; lamp: Draw; bed: Draw; board: Draw; fridge: Draw;
  back: string; plank: string; // behind and below the books in the shelf
  bookend: [side: string, top: string];
  noteShade: string; // below the notes on the board
  light?: string; // the color of its lamps, as 'r,g,b'
}

// Draws from (0, 0), which is easier to read.
export const placed = (draw: (r: Rect, state: { on: boolean; now: number }) => void): Draw =>
  (r, x, y, state) => draw((color, px, py, w, h) => r(color, x + px, y + py, w, h), state);
export const dots = (r: Rect, color: string, ...at: [x: number, y: number][]) => at.forEach(([x, y]) => r(color, x, y, 1, 1));
