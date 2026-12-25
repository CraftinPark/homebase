import { TINY_ROW, type RoomBooks, type TinyBook } from '../library';
import type { Levels } from '../music';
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

function paintBooks(r: Rect, books: TinyBook[], left: number, bottom: number) {
  for (const b of books) {
    const x = left + b.x, top = bottom - b.h;
    r(b.base, x, top, b.w, b.h);
    r(b.light, x, top, 1, b.h);
    r(b.dark, x + b.w - 1, top, 1, b.h);
    r(b.ink, x, top + 1, b.w - 1, 1);
  }
}

// Each painter draws at (x, y), the top left pixel of the furniture's floor tiles.
interface Extra {
  books: RoomBooks;
  music: Levels | null;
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
  // A counter with a fruit bowl, a sink, a protein shaker and a stove, and a shelf and a hood on the wall.
  kitchen(r, x, y, { now }) {
    r('#e6d8c0', x, y - 22, 64, 16);
    for (let row = 0; row < 4; row++) {
      r('#cdbb9f', x, y - 19 + row * 4, 64, 1);
      for (let i = row % 2 * 4 + 3; i < 64; i += 8) r('#cdbb9f', x + i, y - 22 + row * 4, 1, 3);
    }
    // The shelf: a jar of pasta, a jar of greens, two mugs and a small plant.
    r('#b57a4c', x + 2, y - 24, 38, 2);
    r('#5b3622', x + 2, y - 22, 38, 1);
    for (const [jx, color] of [[4, '#e8b04a'], [11, '#7fb069']] as const) {
      r('#d8e6ea', x + jx, y - 32, 5, 8);
      r(color, x + jx + 1, y - 30, 3, 6);
      r('#94603a', x + jx, y - 33, 5, 2);
    }
    for (const [mx, color] of [[18, '#e2574f'], [25, '#5a6fb5']] as const) {
      r(color, x + mx, y - 28, 4, 4);
      r(color, x + mx + 4, y - 27, 1, 2);
    }
    r('#4e8a4a', x + 32, y - 31, 6, 4);
    r('#7fb069', x + 34, y - 33, 2, 4);
    r('#d9805a', x + 33, y - 27, 4, 3);
    // The hood.
    r('#8f96a6', x + 49, y - 36, 8, 8);
    r('#b9c0cd', x + 45, y - 28, 16, 3);
    r('#8f96a6', x + 44, y - 25, 18, 2);

    // The cabinets, and the oven under the stove.
    r('#4d6b62', x, y - 4, 64, 17);
    r('#2b2440', x + 1, y + 13, 62, 2);
    for (const dx of [1, 15, 29]) {
      r('#6f9486', x + dx, y - 2, 13, 14);
      r('#83a899', x + dx, y - 2, 13, 1);
      r('#e8b04a', x + dx + 5, y + 1, 3, 1);
    }
    r('#3b404d', x + 43, y - 4, 20, 17);
    r('#16181f', x + 46, y + 2, 14, 8);
    r('#ff9d4d', x + 48, y + 7, 10, 1);
    r('#b9c0cd', x + 46, y, 14, 1);
    for (const dx of [46, 50, 55, 59]) r('#d8dce6', x + dx, y - 3, 1, 1);
    r('#f4eadb', x, y - 8, 43, 3);
    r('#c9b89c', x, y - 5, 43, 1);
    r('#5b6270', x + 43, y - 8, 20, 4);
    r('#16181f', x + 45, y - 8, 7, 1);
    r('#16181f', x + 54, y - 8, 7, 1);

    // The fruit bowl.
    r('#ffd76a', x + 4, y - 15, 2, 4);
    r('#ffd76a', x + 5, y - 13, 4, 2);
    r('#e2574f', x + 7, y - 15, 4, 4);
    r('#4e8a4a', x + 9, y - 16, 1, 1);
    r('#f0913d', x + 11, y - 14, 3, 3);
    r('#5a86b5', x + 3, y - 11, 12, 2);
    r('#476d96', x + 5, y - 9, 8, 2);
    // The sink.
    r('#8f96a6', x + 19, y - 7, 10, 1);
    r('#d8dce6', x + 23, y - 14, 1, 7);
    r('#d8dce6', x + 23, y - 14, 4, 1);
    r('#d8dce6', x + 26, y - 13, 1, 2);
    // The shaker.
    r('#2b2440', x + 34, y - 17, 5, 3);
    r('#2b2440', x + 35, y - 18, 2, 1);
    r('#d8e6ea', x + 34, y - 14, 5, 7);
    r('#c99a72', x + 34, y - 11, 5, 4);
    // A pot with steam.
    r('#e2574f', x + 53, y - 13, 9, 5);
    r('#b23f3c', x + 53, y - 9, 9, 1);
    r('#d8dce6', x + 53, y - 14, 9, 1);
    r('#2b2440', x + 57, y - 15, 1, 1);
    for (let i = 0; i < 2; i++) {
      const t = (now / 2400 + i / 2) % 1;
      r(`rgba(255,255,255,${0.5 * (1 - t)})`, x + 55 + i * 4 + Math.round(Math.sin(t * 6 + i)), y - 16 - Math.round(t * 7), 1, 2);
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
};
