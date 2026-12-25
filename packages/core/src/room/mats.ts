import { mix } from './light';
import type { Rect } from './sprites';

// Every mat lies in the middle of this area, and paints itself from the area's top left.
export const MAT_W = 96, MAT_H = 48;

// For each row, how far an oval or round mat reaches to each side of its middle.
function oval(r: Rect, color: string, halfW: number, halfH: number) {
  for (let y = -halfH; y < halfH; y++) {
    const half = Math.round(halfW * Math.sqrt(1 - ((y + 0.5) / halfH) ** 2));
    if (half > 0) r(color, MAT_W / 2 - half, MAT_H / 2 + y, half * 2, 1);
  }
}

// Pixel art as text, one letter per pixel.
function stamp(r: Rect, rows: string[], colors: Record<string, string>, x: number, y: number) {
  rows.forEach((row, dy) => [...row].forEach((c, dx) => { if (c !== '.') r(colors[c], x + dx, y + dy, 1, 1); }));
}

const DAISY = ['.ww.', 'wyyw', 'wyyw', '.ww.'];
const PAW = ['.p.p.', 'p.p.p', '.ppp.', 'ppppp', '.p.p.'];

export const MAT_PAINT = {
  classic(r) {
    r(mix('#c4604c', '#000000', 0.2), 0, 0, 96, 48);
    r('#e8b04a', 3, 3, 90, 42);
    r('#c4604c', 5, 5, 86, 38);
    r('#e8b04a', 9, 9, 78, 1);
    r('#e8b04a', 9, 38, 78, 1);
  },
  striped(r) {
    const colors = ['#e9dfc9', '#6f9aa8', '#e9dfc9', '#d99a5b'];
    for (let x = 3, i = 0; x < 93; x += 6, i++) r(colors[i % 4], x, 4, 6, 40);
    r('#c9bca0', 3, 43, 90, 1);
    // Fringes at both ends.
    for (let y = 4; y < 44; y += 2) {
      r('#e9dfc9', 0, y, 3, 1);
      r('#e9dfc9', 93, y, 3, 1);
    }
  },
  braided(r) {
    const rings = ['#7a5a48', '#c98f6a', '#e6cfa8', '#8fa888', '#e6cfa8', '#c98f6a', '#7a5a48'];
    rings.forEach((color, i) => oval(r, color, 48 - i * 6, 24 - i * 3));
  },
  meadow(r) {
    r('#4e7a4a', 1, 0, 94, 48);
    r('#4e7a4a', 0, 1, 96, 46);
    r('#7fb069', 2, 2, 92, 44);
    for (let y = 5, row = 0; y < 44; y += 5, row++) for (let x = 5 + row % 2 * 5; x < 92; x += 10) r('#93c27c', x, y, 1, 2);
    for (const [x, y] of [[9, 8], [30, 16], [52, 7], [76, 13], [16, 31], [42, 34], [64, 27], [83, 35]]) {
      stamp(r, DAISY, { w: '#fffaf0', y: '#f2c14e' }, x, y);
    }
  },
  paws(r) {
    r('#c98aa0', 2, 0, 92, 48);
    r('#c98aa0', 0, 2, 96, 44);
    r('#f3cfd6', 3, 3, 90, 42);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
      const x = 8 + i * 14 + row % 2 * 6;
      if (x < 86) stamp(r, PAW, { p: '#d995a8' }, x, 8 + row * 13);
    }
  },
  moon(r) {
    oval(r, '#1f2342', 24, 24);
    oval(r, '#38407a', 22, 22);
    // A crescent: a full moon with a piece in the mat's color over it.
    for (let y = -11; y < 11; y++) {
      const half = Math.round(11 * Math.sqrt(1 - ((y + 0.5) / 11) ** 2));
      const cut = Math.abs(y + 3) < 9 ? Math.round(9 * Math.sqrt(1 - ((y + 3) / 9) ** 2)) : 0;
      const left = 46 - half, right = cut ? Math.min(46 + half, 51 - cut) : 46 + half;
      if (right > left) r('#f4e3a4', left, 24 + y, right - left, 1);
    }
    for (const [x, y] of [[52, 17], [59, 26], [50, 25], [56, 11], [36, 9], [33, 34], [60, 35]]) {
      r('#f2d58a', x - 1, y, 3, 1);
      r('#f2d58a', x, y - 1, 1, 3);
    }
  },
} satisfies Record<string, (r: Rect) => void>;

export type MatId = keyof typeof MAT_PAINT;
