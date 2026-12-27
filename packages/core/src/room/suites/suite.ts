import { mix } from '../light';
import { armAt, type RecordPlayer } from '../player';
import type { Rect } from '../sprites';

type Draw = (r: Rect, x: number, y: number, state: { on: boolean; now: number }) => void; // on: its lamp is on
export interface Suite {
  shelf: Draw; table: Draw; desk: Draw; desklamp: Draw; bedlamp: Draw; lamp: Draw; bed: Draw; board: Draw; fridge: Draw;
  lowcase: Draw; // for the Bible, with two rows for books that are drawn later. From (0, -8) to (44, 15)
  // The record turns when it is on, and the bars follow the sound. From (0, -12) to (22, 15), and a horn can be higher.
  music: (r: Rect, x: number, y: number, player: RecordPlayer) => void;
  back: string; plank: string; // behind and below the books in the shelf
  bookend: [side: string, top: string];
  noteShade: string; // below the notes on the board
  light?: string; // the color of its lamps, as 'r,g,b'
}

// Draws from (0, 0), which is easier to read.
export const placed = (draw: (r: Rect, state: { on: boolean; now: number }) => void): Draw =>
  (r, x, y, state) => draw((color, px, py, w, h) => r(color, x + px, y + py, w, h), state);
export const dots = (r: Rect, color: string, ...at: [x: number, y: number][]) => at.forEach(([x, y]) => r(color, x, y, 1, 1));

// Bars for bass, mid and high, and beside them what a click does: play or pause. On a dark screen of 18 x 9 pixels.
export function paintScreen(r: Rect, x: number, y: number, { on, power, levels }: RecordPlayer, [idle, off, lit]: [bars: string, sign: string, lit: string]) {
  const light = Math.min(1, power * 2), sign = mix(off, lit, light);
  if (on) for (const bar of [13, 15]) r(sign, x + bar, y + 2, 1, 5);
  else [5, 3, 1].forEach((height, i) => r(sign, x + 13 + i, y + 2 + i, 1, height));
  for (let i = 0; i < 3; i++) {
    const height = 1 + Math.round(levels[i] * 6);
    r(mix(idle, lit, light), x + 1 + i * 3, y + 8 - height, 2, height);
  }
}

// A record of 13 x 5 pixels, seen from the side, whose shine and label turn.
export function paintRecord(r: Rect, x: number, y: number, { angle }: RecordPlayer, [disc, shine, label, dot]: [disc: string, shine: string, label: string, dot: string]) {
  [7, 11, 13, 11, 7].forEach((width, i) => r(disc, x + 6 - Math.floor(width / 2), y + i, width, 1));
  for (const turn of [0, Math.PI]) r(shine, x + 5 + Math.round(Math.cos(angle + turn) * 4), y + 2 + Math.round(Math.sin(angle + turn) * 1.6), 2, 1);
  r(label, x + 5, y + 1, 3, 3);
  r(dot, x + 6 + (Math.cos(angle) < 0 ? 1 : 0), y + 2, 1, 1);
}
export function paintArm(r: Rect, x: number, y: number, { power }: RecordPlayer, color: string) {
  for (const [ax, ay] of armAt(power)) r(color, x + ax, y + ay, 1, 1);
}
