import { TINY_ROW, type RoomBooks, type TinyBook } from '../library';
import type { Levels } from '../music';
import { coverOf } from '../weather';
import { fade, mix, type Lights, type Sky } from './light';
import { VIEW_H, VIEW_PAINT, VIEW_W, type ViewId } from './scenery';
import { paintFalling, paintFog, paintLightning, veilLand } from './weatherArt';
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

function paintSwitch(r: Rect, x: number, y: number, on: boolean) {
  r('#5f5674', x, y, 4, 7);
  r('#efe6d2', x, y, 4, 6);
  r(on ? '#e8a33a' : '#8a8299', x + 1, on ? y + 1 : y + 3, 2, 2);
}

// Each painter draws at (x, y), the top left pixel of the furniture's floor tiles.
interface Extra {
  books: RoomBooks;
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
    for (const stack of books.top) {
      let bottom = y - 28;
      r('rgba(20,16,30,.3)', x + stack[0].x, bottom, stack[0].w + 1, 1);
      for (const b of stack) {
        const left = x + b.x, top = bottom - b.h;
        r(b.base, left, top, b.w, b.h);
        r(b.light, left, top, b.w, 1);
        r(b.dark, left, bottom - 1, b.w, 1);
        r(b.ink, left + 1, top, 1, b.h);
        bottom = top;
      }
    }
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
    r('#5b3622', x + 26, y + 2, 4, 13);
    r('#7a4a2b', x + 6, y + 2, 20, 3);
    r('#94603a', x, y - 5, 32, 7);
    r('#b57a4c', x, y - 5, 32, 2);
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
    paintSwitch(r, x + 6, y - 4, lights.ceiling > 0);
  },
  lamp(r, x, y, { lights }) {
    r('#2b2440', x + 4, y + 12, 8, 2);
    r('#2b2440', x + 7, y - 14, 2, 26);
    const shade = lights.lamp ? '#f0d9a0' : '#b5a27a';
    r(shade, x + 4, y - 24, 8, 2);
    r(shade, x + 3, y - 22, 10, 4);
    r(lights.lamp ? '#fff2c0' : '#a08d68', x + 2, y - 18, 12, 4);
  },
  // Its head is against the left wall. Seen a little from above: the top of the mattress, then its side.
  bed(r, x, y) {
    r('#3a2218', x + 1, y + 28, 3, 3);
    r('#3a2218', x + 43, y + 28, 3, 3);
    r('#5b3622', x + 3, y + 24, 42, 5);
    r('#7a4a2b', x + 3, y + 24, 42, 1);
    r('#f3ead8', x + 4, y - 1, 40, 19);
    r('#cfc3ac', x + 4, y + 18, 40, 6);
    r('#d8ccb6', x + 6, y + 3, 10, 13);
    r('#ffffff', x + 6, y + 2, 10, 12);
    // The blanket hangs over the side, with its edge folded back.
    r('#5a6fb5', x + 19, y - 1, 25, 19);
    r('#48599a', x + 19, y + 18, 25, 5);
    r('#7387cc', x + 19, y - 1, 4, 19);
    r('#5f72b6', x + 19, y + 18, 4, 5);
    // The headboard, and a lower board at the foot.
    r('#5b3622', x, y - 10, 4, 39);
    r('#7a4a2b', x, y - 10, 3, 27);
    r('#94603a', x, y - 10, 4, 1);
    r('#5b3622', x + 44, y - 3, 3, 32);
    r('#7a4a2b', x + 44, y - 3, 2, 21);
    r('#94603a', x + 44, y - 3, 3, 1);
  },
  // A small retro fridge.
  fridge(r, x, y) {
    r('#2b2440', x + 5, y + 13, 3, 2);
    r('#2b2440', x + 24, y + 13, 3, 2);
    r('#4f8f8c', x + 3, y - 26, 26, 39);
    r('#4f8f8c', x + 4, y - 27, 24, 1);
    r('#a5dcd3', x + 4, y - 26, 24, 2); // its top
    r('#7cc4bb', x + 4, y - 24, 23, 11); // the freezer's door
    r('#7cc4bb', x + 4, y - 11, 23, 23);
    r('#a5dcd3', x + 4, y - 24, 1, 11);
    r('#a5dcd3', x + 4, y - 11, 1, 23);
    r('#3a6d6b', x + 4, y - 13, 24, 2);
    for (const [hy, height] of [[-21, 6], [-8, 9]]) {
      r('#e8eef2', x + 7, y + hy, 1, height);
      r('#8f96a6', x + 8, y + hy, 1, height);
    }
    // A note and two magnets.
    r('#f4eadb', x + 14, y - 6, 7, 8);
    r('#e2574f', x + 17, y - 7, 2, 2);
    r('#b9a98f', x + 15, y - 3, 5, 1);
    r('#b9a98f', x + 15, y - 1, 4, 1);
    r('#ffd76a', x + 23, y - 4, 2, 2);
  },
};

// The sky in the window, in pixels from the view's top left. What is below it is in scenery.ts.
const STARS = [[3, 3], [10, 7], [16, 2], [23, 9], [35, 12], [6, 13], [27, 4], [31, 8], [13, 12], [38, 3]];
// As many as the weather has, from the first on.
const CLOUDS = [
  { y: 6, w: 10, seconds: 150, start: 0.15 }, { y: 11, w: 7, seconds: 230, start: 0.6 }, { y: 3, w: 6, seconds: 310, start: 0.85 },
  { y: 4, w: 12, seconds: 180, start: 0.45 }, { y: 9, w: 9, seconds: 260, start: 0.9 }, { y: 2, w: 14, seconds: 340, start: 0.25 },
  { y: 7, w: 13, seconds: 210, start: 0.7 }, { y: 1, w: 12, seconds: 280, start: 0.55 },
];

export function paintOutside(rect: Rect, outside: ViewId, sky: Sky, date: Date, now: number) {
  const r: Rect = (color, px, py, w, h) => {
    // Only what is inside the window.
    const left = Math.max(0, px), top = Math.max(0, py), right = Math.min(VIEW_W, px + w), bottom = Math.min(VIEW_H, py + h);
    if (right > left && bottom > top) rect(color, left, top, right - left, bottom - top);
  };
  for (let i = 0; i < VIEW_H; i++) r(mix(sky.top, sky.bottom, i / (VIEW_H - 1)), 0, i, VIEW_W, 1);

  STARS.forEach(([sx, sy], i) => {
    const twinkle = 0.65 + 0.35 * Math.sin(now / (700 + i * 130) + i * 2);
    if (sky.dark > 0.5) r(`rgba(255,255,255,${(sky.dark - 0.5) * 2 * twinkle})`, sx, sy, 1, 1);
  });
  const { weather } = sky, cover = coverOf(weather);
  // A shooting star now and then.
  const shot = now % 47_000 / 700;
  if (sky.dark > 0.9 && shot > 0 && shot < 1) {
    for (let i = 0; i < 5; i++) r(`rgba(255,255,255,${(1 - i / 5) * (1 - shot)})`, Math.round(34 - shot * 24) + i, Math.round(2 + shot * 10) - Math.floor(i / 2), 1, 1);
  }

  // The sun crosses the sky from 6 to 20 o'clock, and the moon during the night.
  const hour = date.getHours() + date.getMinutes() / 60;
  const day = hour >= 6 && hour < 20;
  const way = day ? (hour - 6) / 14 : (hour + 4) % 24 / 10;
  const cx = Math.round(way * 40) - 3, cy = Math.round(19 - 17 * Math.sin(way * Math.PI));
  if (day) {
    r('rgba(255,242,176,.3)', cx - 1, cy, 8, 6);
    r('rgba(255,242,176,.3)', cx, cy - 1, 6, 8);
    r('#fff2b0', cx + 1, cy, 4, 6);
    r('#fff2b0', cx, cy + 1, 6, 4);
  } else {
    r('#f4efd0', cx + 1, cy, 4, 6);
    r('#f4efd0', cx, cy + 1, 6, 4);
    r('#d5cfae', cx + 2, cy + 2, 1, 1);
    r('#d5cfae', cx + 3, cy + 4, 1, 1);
  }

  // A closed layer of clouds hides the sun, the moon and the stars.
  if (cover > 0) for (let i = 0; i < VIEW_H; i++) r(fade(mix(sky.top, sky.bottom, i / (VIEW_H - 1)), cover), 0, i, VIEW_W, 1);
  const cloud = fade(sky.dark > 0.5 ? '#96a0cd' : mix('#ffffff', weather.falling === 'rain' ? '#76819a' : '#a3adbd', cover), (0.9 - 0.65 * sky.dark) * (1 - 0.35 * cover));
  for (const { y, w, seconds, start } of CLOUDS.slice(0, Math.round(weather.clouds * CLOUDS.length))) {
    const left = Math.round((now / 1000 / seconds + start) % 1 * (VIEW_W + w)) - w;
    r(cloud, left, y, w, 2);
    r(cloud, left + 2, y - 1, w - 5, 1);
  }

  if (weather.thunder) paintLightning(r, now);

  // Two birds fly by every half a minute, only by day and in good weather.
  const flight = now % 31_000 / 9000;
  if (sky.dark < 0.3 && !weather.falling && !weather.fog && flight > 0 && flight < 1) {
    for (const [behind, dy] of [[0, 0], [5, 2]]) {
      const bx = Math.round(flight * 52) - 4 - behind, by = Math.round(8 + dy + Math.sin(flight * 9));
      const wing = Math.floor(now / 180 + behind) % 2 ? -1 : 1;
      r('#3b3f5c', bx, by, 1, 1);
      r('#3b3f5c', bx - 1, by + wing, 1, 1);
      r('#3b3f5c', bx + 1, by + wing, 1, 1);
    }
  }

  // Where the land begins in each column. Single pixels, such as a windmill's blades, and smoke don't count.
  const tops = Array<number>(VIEW_W).fill(VIEW_H);
  VIEW_PAINT[outside]((color, x, y, w, h) => {
    r(color, x, y, w, h);
    if (w * h > 1 && !color.startsWith('rgba')) for (let i = Math.max(0, x); i < Math.min(VIEW_W, x + w); i++) tops[i] = Math.min(tops[i], y);
  }, sky, now);
  veilLand(r, tops, sky);
  if (weather.falling) paintFalling(r, sky, now);
  if (weather.fog) paintFog(r, sky, now);
}

export const decor = {
  window(r: Rect, x: number, y: number, outside: ViewId, sky: Sky, date: Date, now: number) {
    r('#7a4a2b', x, y, 44, 30);
    paintOutside((color, px, py, w, h) => r(color, x + 2 + px, y + 2 + py, w, h), outside, sky, date, now);
    r('#7a4a2b', x + 21, y + 2, 2, 26);
    r('#7a4a2b', x + 2, y + 14, 40, 1);
    r('#94603a', x - 2, y + 30, 48, 2);
  },
  // A pressed leaf in a small wooden frame.
  leaf(r: Rect, x: number, y: number) {
    r('#7a4a2b', x, y, 14, 17);
    r('#94603a', x, y, 14, 1);
    r('#efe6d2', x + 1, y + 1, 12, 15);
    ['......l.', '.....ll.', '...lldl.', '..lldll.', '..ldlll.', '.lldll..', '.ldlll..', '.dlll...', '.d......', 'd.......'].forEach((row, dy) =>
      [...row].forEach((letter, dx) => {
        if (letter !== '.') r(letter === 'l' ? '#7f9c68' : '#55734a', x + 3 + dx, y + 3 + dy, 1, 1);
      }));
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
