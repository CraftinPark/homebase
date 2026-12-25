import type { Sprite } from './sprites';

// A picture made of smaller ones. One letter is one pixel; the outline is added around the drawing.
export function drawing(width: number, height: number) {
  const cells = Array.from({ length: height }, () => Array<string>(width).fill('.'));
  const filled = (x: number, y: number) => (cells[y]?.[x] ?? '.') !== '.';
  return {
    stamp(rows: Sprite, x: number, y: number) {
      rows.forEach((row, dy) => [...row].forEach((color, dx) => { if (color !== '.' && cells[y + dy]?.[x + dx]) cells[y + dy][x + dx] = color; }));
    },
    outlined: (): Sprite => cells.map((row, y) => row.map((color, x) => (color === '.'
      && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) ? 'o' : color)).join('')),
  };
}

export const mirror = (rows: Sprite): Sprite => rows.map(row => [...row].reverse().join(''));
