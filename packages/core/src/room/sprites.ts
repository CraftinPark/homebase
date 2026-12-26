import { TINY_ROW, type RoomBooks, type TinyBook } from '../library';
import type { Body } from '../astronomy';
import { coverOf } from '../weather';
import { fade, mix, type Lights, type Sky } from './light';
import { armAt, type RecordPlayer } from './player';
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

function paintBooks(r: Rect, books: TinyBook[], left: number, bottom: number) {
  for (const b of books) {
    const x = left + b.x, top = bottom - b.h;
    r(b.base, x, top, b.w, b.h);
    r(b.light, x, top, 1, b.h);
    r(b.dark, x + b.w - 1, top, 1, b.h);
    r(b.ink, x, top + 1, b.w - 1, 1);
  }
}

// Books that lie on each other, from the bottom up.
function paintStack(r: Rect, stack: TinyBook[], left: number, bottom: number) {
  r('rgba(20,16,30,.3)', left + stack[0].x, bottom, stack[0].w + 1, 1);
  for (const b of stack) {
    const x = left + b.x, top = bottom - b.h;
    r(b.base, x, top, b.w, b.h);
    r(b.light, x, top, b.w, 1);
    r(b.dark, x, bottom - 1, b.w, 1);
    r(b.ink, x + 1, top, 1, b.h);
    bottom = top;
  }
}

function paintSwitch(r: Rect, x: number, y: number, on: boolean) {
  r('#5f5674', x, y, 4, 7);
  r('#efe6d2', x, y, 4, 6);
  r(on ? '#e8a33a' : '#8a8299', x + 1, on ? y + 1 : y + 3, 2, 2);
}

// Each painter draws at (x, y), where the furniture is in world.ts.
interface Extra {
  books: RoomBooks;
  player: RecordPlayer;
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
  // A low table with books that lean on the bookcase to its left, a small block at their other end, and stacks of books to read
  // on the right.
  booktable(r, x, y, { books }) {
    r('#5b3622', x + 2, y + 2, 4, 13);
    r('#5b3622', x + 26, y + 2, 4, 13);
    r('#7a4a2b', x + 6, y + 2, 20, 3);
    r('rgba(20,16,30,.25)', x + 2, y + 2, 28, 1); // under its top
    r('#94603a', x, y - 5, 32, 7);
    r('#b57a4c', x, y - 5, 32, 2);
    const bottom = y - 4;
    for (const stack of books.stacks) paintStack(r, stack, x, bottom);
    const last = books.table[books.table.length - 1];
    if (!last) return;
    const right = x + last.x + last.w;
    r('rgba(20,16,30,.3)', x, bottom, right + 2 - x, 1);
    paintBooks(r, books.table, x, bottom);
    r('#6b4128', right, bottom - 4, 2, 4);
    r('#7a4a2b', right, bottom - 4, 2, 1);
  },
  // A dark gray record player, like a hi-fi, on a small cabinet. When it is on, the record turns, and the bars for bass, mid and high follow
  // the sound.
  music(r, x, y, { player: { on, power, angle, levels } }) {
    x += 9; // against the wall on the right
    y += 16;
    r('#2c2b3d', x, y - 1, 22, 14);
    r('#45445c', x + 1, y + 1, 20, 11);
    r('#7d7b99', x, y - 2, 22, 2);
    r('#1d1b29', x + 1, y + 13, 3, 2);
    r('#1d1b29', x + 18, y + 13, 3, 2);
    r('#120d18', x + 2, y + 2, 18, 9);
    // Beside the bars, the screen shows what a click does: play or pause.
    const sign = mix('#6f9a93', '#6ff2d0', Math.min(1, power * 2));
    if (on) for (const bar of [15, 17]) r(sign, x + bar, y + 4, 1, 5);
    else [5, 3, 1].forEach((height, i) => r(sign, x + 15 + i, y + 4 + i, 1, height));
    for (let i = 0; i < 3; i++) {
      const height = 1 + Math.round(levels[i] * 6);
      r(mix('#3d4a4c', '#6ff2d0', Math.min(1, power * 2)), x + 3 + i * 3, y + 10 - height, 2, height);
    }

    r('#66647f', x, y - 12, 22, 7);
    r('#38374b', x, y - 5, 22, 3);
    [7, 11, 13, 11, 7].forEach((width, i) => r('#17131f', x + 8 - Math.floor(width / 2), y - 11 + i, width, 1));
    for (const turn of [0, Math.PI]) {
      r('#5a5270', x + 7 + Math.round(Math.cos(angle + turn) * 4), y - 9 + Math.round(Math.sin(angle + turn) * 1.6), 2, 1);
    }
    r('#e2574f', x + 7, y - 10, 3, 3);
    r('#ffe3c0', x + 8 + (Math.cos(angle) < 0 ? 1 : 0), y - 9, 1, 1);
    r('#e4e6ee', x + 18, y - 12, 2, 2);
    for (const [ax, ay] of armAt(power)) r('#e4e6ee', x + ax, y + ay, 1, 1);
  },
  desk(r, x, y, { now }) {
    r('#5b3622', x + 1, y + 2, 4, 13);
    r('#5b3622', x + 31, y + 2, 16, 13);
    r('#7a4a2b', x + 32, y + 4, 14, 4);
    r('#7a4a2b', x + 32, y + 9, 14, 4);
    r('#e8b04a', x + 38, y + 5, 2, 1);
    r('#e8b04a', x + 38, y + 10, 2, 1);
    r('#94603a', x, y - 6, 48, 8);
    r('#b57a4c', x, y - 6, 48, 2);
    r('rgba(20,16,30,.25)', x + 1, y + 2, 4, 1); // under the desk's top
    r('rgba(20,16,30,.25)', x + 31, y + 2, 16, 2);
    // An open book: the cover, two pages that rise beside the fold, and lines of text.
    r('rgba(38,20,48,.26)', x + 12, y - 5, 22, 7);
    r('#8c3f4d', x + 12, y - 6, 22, 7);
    r('#d9c9a3', x + 13, y - 6, 20, 6);
    r('#f6ecd2', x + 13, y - 7, 9, 6);
    r('#f6ecd2', x + 24, y - 7, 9, 6);
    r('#e6d8b4', x + 22, y - 6, 2, 6);
    r('#b9a47c', x + 23, y - 6, 1, 6);
    [6, 7, 4].forEach((width, i) => r('#a3987f', x + 14, y - 6 + i * 2, width, 1));
    [7, 5, 6].forEach((width, i) => r('#a3987f', x + 25, y - 6 + i * 2, width, 1));
    // A cup of coffee, with steam.
    r('rgba(38,20,48,.26)', x + 3, y - 4, 6, 2);
    r('#e9e4f0', x + 3, y - 9, 6, 6);
    r('#4a2b1b', x + 4, y - 9, 4, 1);
    r('#bdb5cc', x + 3, y - 4, 6, 1);
    r('#e9e4f0', x + 9, y - 8, 2, 1);
    r('#e9e4f0', x + 10, y - 7, 1, 1);
    r('#e9e4f0', x + 9, y - 6, 2, 1);
    for (let i = 0; i < 3; i++) {
      const t = (now / 3600 + i / 3) % 1;
      r(`rgba(255,255,255,${(0.5 * Math.sin(t * Math.PI)).toFixed(3)})`, x + 5 + Math.round(Math.sin(t * 5 + i * 2)), y - 11 - Math.round(t * 7), 1, 2);
    }
  },
  desklamp(r, x, y, { lights }) {
    r('rgba(38,20,48,.26)', x + 6, y - 4, 6, 1);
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
  // A small lamp on a nightstand right against the bed, which hides all but its top.
  bedlamp(r, x, y, { lights }) {
    r('#94603a', x + 4, y + 5, 13, 11);
    r('#b57a4c', x + 4, y + 5, 13, 1);
    r('#7a4a2b', x + 16, y + 6, 1, 10);
    r('#2b2440', x + 8, y + 10, 4, 1);
    r('#2b2440', x + 9, y + 6, 2, 4);
    r(lights.bedlamp ? '#e8b04a' : '#a87d3a', x + 7, y, 6, 3);
    r(lights.bedlamp ? '#e8b04a' : '#a87d3a', x + 6, y + 3, 8, 2);
    r(lights.bedlamp ? '#fff2c0' : '#7d6138', x + 6, y + 5, 8, 1);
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
  // Food above, and water below.
  bowls(r, x, y) {
    for (const [top, bowl, light, dark, content, shine] of [
      [y + 7, '#e2574f', '#f08a7c', '#b03f3f', '#8a5a34', '#b07a48'], [y + 23, '#5a8fd0', '#8ab8ea', '#4270ab', '#a8e4ff', '#e6faff'],
    ] as const) {
      r(light, x + 4, top, 9, 1);
      r(content, x + 5, top, 7, 2);
      r(shine, x + 7, top, 2, 1);
      r(bowl, x + 3, top + 1, 2, 3);
      r(bowl, x + 12, top + 1, 2, 3);
      r(bowl, x + 4, top + 2, 9, 2);
      r(dark, x + 4, top + 4, 9, 1);
    }
  },
  // A cork board with pinned notes, like the To-do page.
  board(r, x, y) {
    r('#5b3622', x, y, 34, 21);
    r('#8a5a36', x, y, 34, 20);
    r('#a56c42', x, y, 34, 1);
    r('#c28d58', x + 2, y + 2, 30, 17);
    r('#8f6238', x + 2, y + 2, 30, 1); // the frame's shadow
    for (const [dx, dy] of [[12, 5], [22, 4], [30, 9], [3, 15], [13, 17], [21, 13], [30, 17]]) r('#d3a06a', x + dx, y + dy, 1, 1);
    for (const [dx, dy, w, h, paper, ink, pin] of [
      [4, 4, 7, 8, '#fff0b3', '#b39b58', '#e0504f'], [14, 5, 7, 7, '#cdeedd', '#7fae98', '#e0504f'], [24, 4, 6, 7, '#ffd6d9', '#c48a92', '#5a8fd0'],
      [6, 14, 6, 4, '#d6defc', '#8b97c9', '#e0504f'], [15, 14, 5, 4, '#fff0b3', '#b39b58', '#5a8fd0'], [23, 13, 7, 5, '#cdeedd', '#7fae98', '#e0504f'],
    ] as const) {
      r('#8f6238', x + dx + 1, y + dy + 1, w, h);
      r(paper, x + dx, y + dy, w, h);
      for (let line = 2; line < h - 1; line += 2) r(ink, x + dx + 1, y + dy + line, w - 2 - line % 4 / 2, 1);
      r(pin, x + dx + Math.floor(w / 2), y + dy, 1, 1);
    }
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

export function paintOutside(rect: Rect, outside: ViewId, sky: Sky, now: number) {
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

  // The sun and the moon cross the sky as they do where you are: low in winter, and the moon in its phase.
  const { sun, moon, south } = sky;
  const placeOf = ({ altitude, way }: Body) => ({
    x: Math.round((south ? 1 - way : way) * 40) - 3,
    y: Math.round(19 - 17 * Math.sqrt(Math.max(0, Math.sin(altitude * Math.PI / 180)))),
  });
  if (moon.altitude > -1) {
    const { x, y } = placeOf(moon);
    const edge = Math.cos(moon.phase * Math.PI * 2), waxing = moon.phase < 0.5;
    const light = 0.35 + 0.65 * sky.dark; // pale by day
    for (let py = 0; py < 6; py++) for (let px = 0; px < 6; px++) {
      if ((py === 0 || py === 5) && (px === 0 || px === 5)) continue;
      const across = (south ? 5 - px : px) - 2.5, half = Math.sqrt(9 - (py - 2.5) ** 2);
      const lit = waxing ? across > edge * half : across < -edge * half;
      const crater = (px === 2 && py === 2) || (px === 3 && py === 4);
      if (lit) r(fade(crater ? '#d5cfae' : '#f4efd0', light), x + px, y + py, 1, 1);
      else if (sky.dark > 0.97) r(fade('#2a3158', 0.8), x + px, y + py, 1, 1); // its dark side, only against the night
    }
  }
  if (sun.altitude > -1) {
    const { x, y } = placeOf(sun);
    const color = mix('#ffb36b', '#fff2b0', Math.min(1, Math.max(0, sun.altitude / 12)));
    r(fade(color, 0.3), x - 1, y, 8, 6);
    r(fade(color, 0.3), x, y - 1, 6, 8);
    r(color, x + 1, y, 4, 6);
    r(color, x, y + 1, 6, 4);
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
  window(r: Rect, x: number, y: number, outside: ViewId, sky: Sky, now: number) {
    r('#7a4a2b', x, y, 44, 30);
    paintOutside((color, px, py, w, h) => r(color, x + 2 + px, y + 2 + py, w, h), outside, sky, now);
    r('#7a4a2b', x + 21, y + 2, 2, 26);
    r('#7a4a2b', x + 2, y + 14, 40, 2);
    r('#94603a', x - 2, y + 30, 48, 2);
  },
};
