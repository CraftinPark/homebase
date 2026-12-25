import { MACROS, type DietDay } from '../diet';
import { TINY_ROW, type RoomBooks, type TinyBook } from '../library';
import type { Levels } from '../music';
import { mix, type Lights, type Sky } from './light';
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

const LETTERS = { protein: '111101111100100', carbs: '111100100100111', fat: '111100110100100' };

function paintGlyph(r: Rect, bits: string, x: number, y: number, color: string, size: number) {
  [...bits].forEach((bit, n) => {
    if (bit === '1') r(color, x + n % 3 * size, y + Math.floor(n / 3) * size, size, size);
  });
}

// A space leaves the place of a digit empty.
function paintDigits(r: Rect, text: string, x: number, y: number, color: string, size: number) {
  [...text].forEach((d, i) => {
    if (d !== ' ') paintGlyph(r, DIGITS[Number(d)], x + i * (3 * size + 1), y, color, size);
  });
}

function paintBooks(r: Rect, books: TinyBook[], left: number, bottom: number) {
  for (const b of books) {
    const x = left + b.x, top = bottom - b.h;
    r(b.base, x, top, b.w, b.h);
    r(b.light, x, top, 1, b.h);
    r(b.dark, x + b.w - 1, top, 1, b.h);
    r(b.ink, x, top + 1, b.w - 1, 1);
  }
}

function paintSwitch(r: Rect, x: number, y: number, on: boolean) {
  r('#5f5674', x, y, 4, 7);
  r('#efe6d2', x, y, 4, 6);
  r(on ? '#e8a33a' : '#8a8299', x + 1, on ? y + 1 : y + 3, 2, 2);
}

// Each painter draws at (x, y), the top left pixel of the furniture's floor tiles.
interface Extra {
  books: RoomBooks;
  diet: DietDay;
  music: Levels | null;
  lights: Lights;
  now: number;
}
export const furniture: Record<ThingName, (r: Rect, x: number, y: number, extra: Extra) => void> = {
  shelf(r, x, y, { books }) {
    r('#4a2b1b', x, y - 26, 48, 41);
    r('#7a4a2b', x + 1, y - 25, 46, 37);
    r('#94603a', x + 1, y - 25, 1, 37); // light on the left edge of each side
    r('#94603a', x + 45, y - 25, 1, 37);
    // A molding along the top, and a base with an arch cut out.
    r('#a56c42', x, y - 32, 48, 5); // its top, seen from above, as deep as the bookcase
    r('#b57a4c', x, y - 27, 48, 1);
    r('#94603a', x, y - 26, 48, 1);
    r('#4a2b1b', x + 1, y - 25, 46, 1);
    r('#7a4a2b', x + 1, y + 12, 46, 2);
    r('#2a1812', x + 6, y + 13, 36, 2);
    for (let row = 0; row < 3; row++) {
      const left = x + 3, bottom = y - 13 + row * 12;
      // Seen a little from above: the dark back, then the top of the plank, on which the books stand.
      r('#2e1a12', left, bottom - 10, TINY_ROW, 7);
      r('#5e3823', left, bottom - 3, TINY_ROW, 3);
      paintBooks(r, books.shelf[row], left, bottom - 1);
    }
  },
  // A low table with books that lean on the bookcase to its left, and a small block at their other end.
  booktable(r, x, y, { books }) {
    r('#5b3622', x + 2, y + 2, 4, 13);
    r('#5b3622', x + 42, y + 2, 4, 13);
    r('#7a4a2b', x + 6, y + 2, 36, 3);
    r('#94603a', x, y - 5, 48, 7);
    r('#b57a4c', x, y - 5, 48, 2);
    const last = books.table[books.table.length - 1];
    if (!last) return;
    const right = x + last.x + last.w, bottom = y - 4;
    r('rgba(20,16,30,.3)', x, bottom, right + 2 - x, 1);
    paintBooks(r, books.table, x, bottom);
    r('#6b4128', right, bottom - 4, 2, 4);
    r('#7a4a2b', right, bottom - 4, 2, 1);
  },
  // A record player on a cabinet with speakers. When it is on, the record turns, notes rise, and the
  // speakers and the bars for bass, mid and high follow the sound.
  music(r, x, y, { music, now }) {
    y += 16; // it stands on the front one of its two rows
    const beat = music !== null && music[0] > 0.6;
    r('#5b3622', x, y - 6, 32, 19);
    r('#7a4a2b', x + 1, y - 4, 30, 16);
    r('#b57a4c', x, y - 7, 32, 2);
    r('#3a2218', x + 2, y + 13, 3, 2);
    r('#3a2218', x + 27, y + 13, 3, 2);
    for (const sx of [x + 2, x + 22]) {
      r('#231a26', sx, y - 3, 8, 14);
      r('#5d5668', sx + 3, y - 1, 2, 2);
      if (beat) r('#8a8299', sx + 1, y + 3, 6, 6);
      else r('#5d5668', sx + 2, y + 4, 4, 4);
      r('#231a26', sx + 3, y + 5, 2, 2);
    }
    r('#120d18', x + 11, y - 3, 10, 14);
    ['#ff7fae', '#ffd76a', '#6ff2d0'].forEach((color, i) => {
      const height = music ? 1 + Math.round(music[i] * 11) : 1;
      r(music ? color : '#3d4a4c', x + 12 + i * 3, y + 10 - height, 2, height);
    });

    r('#94603a', x, y - 18, 32, 8);
    r('#5b3622', x, y - 10, 32, 3);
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
  },
  desklamp(r, x, y, { lights }) {
    r('#2b2440', x + 6, y - 5, 6, 1);
    r('#2b2440', x + 9, y - 14, 1, 9);
    r(lights.desklamp ? '#e8b04a' : '#a87d3a', x + 5, y - 18, 7, 4);
    r(lights.desklamp ? '#fff2c0' : '#7d6138', x + 5, y - 14, 7, 1);
  },
  // The switch for the ceiling light: up is on.
  switch(r, x, y, { lights }) {
    paintSwitch(r, x + 1, y, lights.ceiling > 0);
  },
  // The switch for the string of lights, with its cord.
  stringswitch(r, x, y, { lights }) {
    r('#3a3350', x + 12, y - 29, 1, 29);
    paintSwitch(r, x + 11, y, lights.string > 0);
  },
  lamp(r, x, y, { lights }) {
    r('#2b2440', x + 4, y + 12, 8, 2);
    r('#2b2440', x + 7, y - 14, 2, 26);
    const shade = lights.lamp ? '#f0d9a0' : '#b5a27a';
    r(shade, x + 4, y - 24, 8, 2);
    r(shade, x + 3, y - 22, 10, 4);
    r(lights.lamp ? '#fff2c0' : '#a08d68', x + 2, y - 18, 12, 4);
  },
  bed(r, x, y) {
    r('#5b3622', x + 1, y - 8, 30, 54);
    r('#7a4a2b', x + 2, y - 7, 28, 8);
    r('#e6dcc8', x + 3, y + 1, 26, 43);
    r('#ffffff', x + 6, y + 3, 20, 9);
    r('#5a6fb5', x + 3, y + 16, 26, 28);
    r('#7387cc', x + 3, y + 16, 26, 4);
  },
  // Today's calories in large digits with the target next to them, and a bar for each macro. Over the target is orange.
  display(r, x, y, { diet: { eaten, target } }) {
    const left = x + 6, top = y - 21;
    r('#1d1830', left, top, 52, 34);
    r('#0c0a16', left + 1, top + 1, 50, 32);
    const over = target !== null && target.kcal > 0 && eaten.kcal > target.kcal;
    const number = (n: number) => String(Math.min(9999, Math.round(n))).padStart(4);
    paintDigits(r, number(eaten.kcal), left + 3, top + 3, over ? '#ffa45c' : '#6ff2d0', 2);
    if (target?.kcal) paintDigits(r, number(target.kcal), left + 35, top + 8, '#5a8f8a', 1);
    MACROS.forEach(({ id }, i) => {
      const by = top + 15 + i * 6, color = ['#ff7fae', '#ffd76a', '#7ab8ff'][i];
      paintGlyph(r, LETTERS[id], left + 3, by, color, 1);
      r('#2a2740', left + 8, by + 1, 41, 3);
      const goal = target?.[id] ?? 0;
      if (goal > 0) r(eaten[id] > goal ? '#ffa45c' : color, left + 8, by + 1, Math.round(Math.min(1, eaten[id] / goal) * 41), 3);
    });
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
};
