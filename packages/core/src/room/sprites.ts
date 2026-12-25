import { TINY_ROW, type TinyBook } from '../library';
import { mix, type Sky } from './light';
import type { ThingName } from './world';

// Pixel art as text: one letter is one pixel, '.' is transparent. The colors are in hero.ts.
export type Sprite = readonly string[];
export type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

// What an app must be able to draw. `sprite` draws rows `from` up to `to` with the sprite's top left pixel at (x, y).
export interface Painter {
  rect: Rect;
  sprite(sprite: Sprite, x: number, y: number, from: number, to: number): void;
}

// 3x5 clock digits, row by row.
const DIGITS = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111',
];

// Each painter draws at (x, y), the top left pixel of the furniture's floor tiles.
interface Extra {
  books: TinyBook[][]; // the rows of this bookcase
  weeks: number[]; // average weight of each week
  music: boolean;
  now: number;
}
export const furniture: Record<ThingName, (r: Rect, x: number, y: number, extra: Extra) => void> = {
  shelf(r, x, y, { books }) {
    r('#5b3622', x, y - 26, 48, 40);
    r('#7a4a2b', x + 1, y - 25, 46, 38);
    for (let row = 0; row < 3; row++) {
      const left = x + 3, bottom = y - 13 + row * 12;
      r('#3a2218', left, bottom - 10, TINY_ROW, 10);
      for (const b of books[row] ?? []) {
        const bx = left + b.x, top = bottom - b.h;
        r(b.base, bx, top, b.w, b.h);
        if (b.cover) {
          r(b.dark, bx, top, 1, b.h);
          r(b.light, bx + 1, top, b.w - 1, 1);
          r(b.ink, bx + 3, top + 3, 3, 3);
        } else {
          r(b.light, bx, top, 1, b.h);
          r(b.dark, bx + b.w - 1, top, 1, b.h);
          r(b.ink, bx, top + 1, b.w - 1, 1);
        }
      }
    }
  },
  // A record player on a cabinet with speakers. When it is on, the record turns, the speakers beat and notes rise.
  music(r, x, y, { music, now }) {
    const beat = music && now % 811 < 200;
    r('#5b3622', x, y - 6, 32, 19);
    r('#7a4a2b', x + 1, y - 4, 30, 16);
    r('#b57a4c', x, y - 7, 32, 2);
    r('#3a2218', x + 2, y + 13, 3, 2);
    r('#3a2218', x + 27, y + 13, 3, 2);
    for (const sx of [x + 3, x + 20]) {
      r('#231a26', sx, y - 3, 9, 14);
      r('#5d5668', sx + 3, y - 1, 3, 3);
      if (beat) r('#8a8299', sx + 1, y + 3, 7, 7);
      else r('#5d5668', sx + 2, y + 4, 5, 5);
      r('#231a26', sx + 4, y + 6, 1, 1);
    }
    r('#231a26', x + 13, y - 3, 6, 14);
    for (let i = 0; i < 3; i++) {
      const height = music ? 2 + Math.round(3 + 3 * Math.sin(now / (150 + i * 40) + i * 2)) : 1;
      r(music ? '#6ff2d0' : '#3d4a4c', x + 14 + i * 2, y + 7 - height, 1, height);
    }
    r(music ? '#7dff8a' : '#6b2f35', x + 15, y + 8, 2, 1);

    r('#94603a', x + 3, y - 18, 26, 8);
    r('#5b3622', x + 3, y - 10, 26, 3);
    [8, 13, 15, 13, 8].forEach((width, i) => r('#17131f', x + 14 - Math.floor(width / 2), y - 17 + i, width, 1));
    for (const turn of [0, Math.PI]) {
      const angle = (music ? now / 260 : 0.6) + turn;
      r('#5a5270', x + 13 + Math.round(Math.cos(angle) * 5), y - 15 + Math.round(Math.sin(angle) * 1.6), 2, 1);
    }
    r('#e2574f', x + 12, y - 16, 4, 3);
    r('#ffe3c0', x + 13 + (music ? Math.floor(now / 200) % 2 : 0), y - 15, 1, 1);
    // The arm lies on the record, or beside it.
    r('#d8dce6', x + 25, y - 18, 3, 3);
    if (music) for (let i = 0; i < 6; i++) r('#d8dce6', x + 24 - i, y - 17 + Math.floor(i / 2), 1, 1);
    else r('#d8dce6', x + 26, y - 15, 1, 5);

    if (music) for (let i = 0; i < 3; i++) {
      const t = (now / 2600 + i / 3) % 1;
      const nx = Math.round(x + 5 + i * 9 + Math.sin(t * 7 + i) * 2), ny = Math.round(y - 23 - t * 18);
      const color = `rgba(${['255,224,138', '255,158,190', '140,226,255'][i]},${1 - t * t})`;
      r(color, nx, ny, 2, 2);
      r(color, nx + 2, ny - 4, 1, 6);
      r(color, nx + 3, ny - 4, 2, 1);
    }
  },
  desk(r, x, y) {
    r('#5b3622', x + 1, y + 2, 4, 13);
    r('#5b3622', x + 31, y + 2, 16, 13);
    r('#7a4a2b', x + 32, y + 4, 14, 4);
    r('#7a4a2b', x + 32, y + 9, 14, 4);
    r('#e8b04a', x + 38, y + 5, 2, 1);
    r('#e8b04a', x + 38, y + 10, 2, 1);
    r('#94603a', x, y - 6, 48, 8);
    r('#b57a4c', x, y - 6, 48, 2);
    r('#1d1830', x + 11, y - 23, 22, 15);
    r('#2b5f8f', x + 12, y - 22, 20, 12);
    r('#9fe6ff', x + 14, y - 20, 9, 1);
    r('#f2c14e', x + 14, y - 18, 6, 1);
    r('#9fe6ff', x + 16, y - 16, 11, 1);
    r('#e89ac0', x + 16, y - 14, 7, 1);
    r('#1d1830', x + 20, y - 8, 4, 3);
    r('#d8d4e0', x + 14, y - 4, 15, 3);
    r('#e03c48', x + 4, y - 7, 4, 4);
    r('#2b2440', x + 38, y - 5, 6, 1);
    r('#2b2440', x + 41, y - 14, 1, 9);
    r('#e8b04a', x + 37, y - 18, 7, 4);
    r('#fff2c0', x + 37, y - 14, 7, 1);
  },
  lamp(r, x, y) {
    r('#2b2440', x + 4, y + 12, 8, 2);
    r('#2b2440', x + 7, y - 14, 2, 26);
    r('#f0d9a0', x + 4, y - 24, 8, 2);
    r('#f0d9a0', x + 3, y - 22, 10, 4);
    r('#fff2c0', x + 2, y - 18, 12, 4);
  },
  bed(r, x, y) {
    r('#5b3622', x + 1, y - 8, 30, 54);
    r('#7a4a2b', x + 2, y - 7, 28, 8);
    r('#e6dcc8', x + 3, y + 1, 26, 43);
    r('#ffffff', x + 6, y + 3, 20, 9);
    r('#5a6fb5', x + 3, y + 16, 26, 28);
    r('#7387cc', x + 3, y + 16, 26, 4);
  },
  scale(r, x, y) {
    r('#8d8d99', x + 1, y + 3, 14, 12);
    r('#e4e4ea', x + 1, y + 2, 14, 11);
    r('#2b2440', x + 5, y + 4, 6, 3);
    r('#7fe08a', x + 6, y + 5, 4, 1);
  },
  armchair(r, x, y) {
    r('#5c2f2a', x + 1, y - 13, 30, 28);
    r('#9c4f42', x + 3, y - 12, 26, 15);
    r('#b2604f', x + 5, y - 10, 22, 11);
    r('#c4705c', x + 6, y + 2, 20, 7);
    r('#9c4f42', x + 1, y - 2, 6, 15);
    r('#9c4f42', x + 25, y - 2, 6, 15);
    r('#b2604f', x + 1, y - 2, 6, 2);
    r('#b2604f', x + 25, y - 2, 6, 2);
  },
  sidetable(r, x, y) {
    r('#5b3622', x + 6, y + 3, 4, 10);
    r('#7a4a2b', x + 1, y, 14, 4);
    r('#94603a', x + 1, y, 14, 1);
    r('#2b2440', x + 7, y - 6, 2, 6);
    r('#e8b04a', x + 3, y - 12, 10, 6);
    r('#fff2c0', x + 3, y - 7, 10, 1);
  },
  // The wall chart shows the real weekly averages.
  chart(r, x, y, { weeks }) {
    r('#3a4252', x, y - 28, 64, 38);
    r('#141a26', x + 2, y - 26, 60, 34);
    for (let i = 1; i < 4; i++) r('#263044', x + 4, y - 26 + i * 8, 56, 1);
    r('#5b6a86', x + 4, y - 24, 1, 30);
    r('#5b6a86', x + 4, y + 5, 56, 1);
    const shown = weeks.slice(-12);
    if (shown.length === 0) return;
    const min = Math.min(...shown), range = Math.max(1, Math.max(...shown) - min);
    const at = (i: number) => y + 2 - Math.round((shown[i] - min) / range * 23);
    const step = shown.length > 1 ? 50 / (shown.length - 1) : 0;
    for (let i = 0; i < shown.length - 1; i++) {
      for (let px = Math.round(i * step); px < Math.round((i + 1) * step); px++) {
        const t = px / step - i, ty = Math.round(at(i) + (at(i + 1) - at(i)) * t);
        r('#58b0ff', x + 7 + px, ty, 1, 2);
      }
    }
    shown.forEach((_, i) => r('#d5ecff', x + 6 + Math.round(i * step), at(i) - 1, 3, 3));
  },
  rack(r, x, y) {
    r('#23262f', x + 2, y - 6, 3, 20);
    r('#23262f', x + 43, y - 6, 3, 20);
    for (const [row, size] of [[-2, 5], [7, 7]]) {
      r('#3b404d', x + 2, y + row + 3, 44, 2);
      for (let i = 0; i < 4; i++) {
        const dx = x + 6 + i * 10;
        r('#a9afbd', dx + 2, y + row, 4, 2);
        r('#16181f', dx, y + row + 1 - Math.floor(size / 2), 3, size);
        r('#16181f', dx + 5, y + row + 1 - Math.floor(size / 2), 3, size);
        r('#4b5160', dx, y + row + 1 - Math.floor(size / 2), 1, size);
      }
    }
  },
  kettlebells(r, x, y) {
    for (const [dx, color] of [[0, '#d9694f'], [8, '#3f9c8f']] as const) {
      r('#16181f', x + dx + 1, y + 3, 6, 5);
      r('#5b6270', x + dx + 3, y + 5, 2, 2);
      r('#16181f', x + dx, y + 7, 8, 7);
      r(color, x + dx + 2, y + 9, 4, 2);
    }
  },
  plant(r, x, y) {
    r('#4e8a4a', x + 2, y - 9, 12, 12);
    r('#7fb069', x + 4, y - 11, 4, 9);
    r('#7fb069', x + 9, y - 6, 4, 6);
    r('#b5623f', x + 4, y + 3, 8, 11);
    r('#d9805a', x + 3, y + 3, 10, 3);
  },
};

export const decor = {
  window(r: Rect, x: number, y: number, sky: Sky) {
    r('#7a4a2b', x, y, 44, 30);
    for (let i = 0; i < 26; i++) r(mix(sky.top, sky.bottom, i / 25), x + 2, y + 2 + i, 40, 1);
    if (sky.dark > 0.5) {
      for (const [sx, sy] of [[5, 5], [12, 9], [18, 4], [25, 11], [37, 14], [8, 15], [29, 17]]) r('#ffffff', x + sx, y + sy, 1, 1);
      r('#f4efd0', x + 32, y + 5, 4, 6);
      r('#f4efd0', x + 31, y + 6, 6, 4);
      r('#d5cfae', x + 33, y + 7, 1, 1);
      r('#d5cfae', x + 34, y + 9, 1, 1);
    } else {
      r('#ffffff', x + 6, y + 9, 9, 2);
      r('#ffffff', x + 9, y + 8, 4, 1);
      r('#ffffff', x + 27, y + 12, 8, 2);
      r('#fff2b0', x + 33, y + 5, 4, 4);
    }
    const hill = mix('#7fb069', '#1c2f3c', sky.dark);
    r(hill, x + 2, y + 23, 40, 5);
    r(hill, x + 8, y + 21, 14, 2);
    r('#7a4a2b', x + 21, y + 2, 2, 26);
    r('#7a4a2b', x + 2, y + 14, 40, 1);
    r('#94603a', x - 2, y + 30, 48, 2);
  },
  clock(r: Rect, x: number, y: number, date: Date) {
    r('#1d1830', x, y, 25, 11);
    r('#0c0a16', x + 1, y + 1, 23, 9);
    const text = String(date.getHours()).padStart(2, '0') + String(date.getMinutes()).padStart(2, '0');
    [...text].forEach((d, i) => [...DIGITS[Number(d)]].forEach((bit, n) => {
      if (bit === '1') r('#6ff2d0', x + 3 + i * 4 + (i > 1 ? 4 : 0) + n % 3, y + 3 + Math.floor(n / 3), 1, 1);
    }));
    if (date.getSeconds() % 2 === 0) {
      r('#6ff2d0', x + 12, y + 4, 1, 1);
      r('#6ff2d0', x + 12, y + 6, 1, 1);
    }
  },
  rug(r: Rect, x: number, y: number, color: string, trim: string, w: number) {
    r(mix(color, '#000000', 0.2), x, y, w, 48);
    r(trim, x + 3, y + 3, w - 6, 42);
    r(color, x + 5, y + 5, w - 10, 38);
    r(trim, x + 9, y + 9, w - 18, 1);
    r(trim, x + 9, y + 38, w - 18, 1);
  },
  picture(r: Rect, x: number, y: number) {
    r('#3a2218', x, y, 22, 17);
    r('#f0c9a0', x + 2, y + 2, 18, 13);
    r('#e2574f', x + 12, y + 4, 4, 4);
    r('#5a6fb5', x + 2, y + 9, 18, 6);
    r('#435699', x + 5, y + 7, 6, 8);
  },
  mat(r: Rect, x: number, y: number) {
    r('#2d7f86', x, y + 4, 64, 24);
    r('#3b9aa0', x + 1, y + 4, 62, 22);
    r('#63b8bb', x + 4, y + 7, 56, 1);
    r('#63b8bb', x + 4, y + 22, 56, 1);
  },
};
