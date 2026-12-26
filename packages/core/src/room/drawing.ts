import type { Sprite } from './sprites';

// A picture made of smaller ones. One letter is one pixel; the outline is added around the drawing.
// Everything is stamped `left` pixels further to the right.
export function drawing(width: number, height: number, left = 0) {
  const cells = Array.from({ length: height }, () => Array<string>(width).fill('.'));
  const filled = (x: number, y: number) => (cells[y]?.[x] ?? '.') !== '.';
  return {
    stamp(rows: Sprite, x: number, y: number) {
      const from = left + x;
      rows.forEach((row, dy) => [...row].forEach((color, dx) => { if (color !== '.' && cells[y + dy]?.[from + dx]) cells[y + dy][from + dx] = color; }));
    },
    outlined: (): Sprite => cells.map((row, y) => row.map((color, x) => (color === '.'
      && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) ? 'o' : color)).join('')),
  };
}

export const mirror = (rows: Sprite): Sprite => rows.map(row => [...row].reverse().join(''));
