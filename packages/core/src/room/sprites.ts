import { TINY_ROW, type RoomBooks, type TinyBook } from '../library';
import { BIBLE, BIBLE_COLORS, OLD_TESTAMENT, type RoomBible } from '../faith';
import type { Body } from '../astronomy';
import { coverOf } from '../weather';
import { paintNotes, type RoomTodos } from './board';
import type { RoomStyle, WallId } from './decoration';
import { fade, mix, type Lights, type Sky } from './light';
import type { RecordPlayer } from './player';
import { VIEW_H, VIEW_PAINT, VIEW_W, type ViewId } from './scenery';
import { SUITES } from './suites';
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

// As if something breathed on the open Bible: every now and then a page turns by itself, and a few specks of light rise
// from it. (x, y) is the top of its fold.
const BREATH_MS = 17_000, TURN_MS = 1500;
function paintBreath(r: Rect, x: number, y: number, now: number) {
  const turn = now % BREATH_MS / TURN_MS;
  if (turn < 1) {
    const angle = Math.PI * turn * turn * (3 - 2 * turn), across = Math.cos(angle) * 6, up = Math.sin(angle) * 2;
    for (let i = 1; i <= 6; i++) r(i < 6 ? '#fffaf0' : '#d9c9a3', x + Math.round(across * i / 6), y - Math.round(up * i / 6), 1, 3);
  }
  for (let i = 0; i < 4; i++) {
    const t = (now / (6100 + i * 900) + i * 0.29) % 1;
    r(`rgba(255,236,180,${(0.55 * Math.sin(t * Math.PI)).toFixed(3)})`, x - 5 + i * 3 + Math.round(Math.sin(t * 6 + i * 2) * 1.5), y - 1 - Math.round(t * 9), 1, 1);
  }
}

// Each painter draws at (x, y), where the furniture is in world.ts.
interface Extra {
  books: RoomBooks;
  todos: RoomTodos;
  bible: RoomBible;
  player: RecordPlayer;
  lights: Lights;
  room: RoomStyle; // the bed, books, board, desk and fridge look as chosen in it; those are in suites.ts
  now: number;
}
export const furniture: Record<ThingName, (r: Rect, x: number, y: number, extra: Extra) => void> = {
  shelf(r, x, y, { books, room, now }) {
    const suite = SUITES[room.books];
    suite.shelf(r, x, y, { on: false, now });
    for (let row = 0; row < 3; row++) {
      const left = x + 3, bottom = y - 13 + row * 12;
      // Seen a little from above: the dark back, then the top of the plank, on which the books stand.
      r(suite.back, left, bottom - 10, TINY_ROW, 7);
      r(suite.plank, left, bottom - 3, TINY_ROW, 3);
      paintBooks(r, books.shelf[row], left, bottom - 1);
    }
  },
  // A low table with books that lean on the bookcase to its left, a small block at their other end, and stacks of books to read
  // on the right.
  booktable(r, x, y, { books, room, now }) {
    const { table, bookend: [side, top] } = SUITES[room.books];
    table(r, x, y, { on: false, now });
    const bottom = y - 4;
    for (const stack of books.stacks) paintStack(r, stack, x, bottom);
    const last = books.table[books.table.length - 1];
    if (!last) return;
    const right = x + last.x + last.w;
    r('rgba(20,16,30,.3)', x, bottom, right + 2 - x, 1);
    paintBooks(r, books.table, x, bottom);
    r(side, right, bottom - 4, 2, 4);
    r(top, right, bottom - 4, 2, 1);
  },
  music(r, x, y, { player, room }) {
    x += 9; // against the wall on the right
    y += 16;
    SUITES[room.music].music(r, x, y, player);
  },
  desk(r, x, y, { room, now }) {
    SUITES[room.desk].desk(r, x, y, { on: false, now });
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
  desklamp(r, x, y, { room, lights, now }) {
    SUITES[room.desk].desklamp(r, x, y, { on: lights.desklamp > 0, now });
  },
  // The switch for the ceiling light: up is on.
  switch(r, x, y, { lights }) {
    paintSwitch(r, x + 6, y - 4, lights.ceiling > 0);
  },
  lamp(r, x, y, { room, lights, now }) {
    SUITES[room.bed].lamp(r, x, y, { on: lights.lamp > 0, now });
  },
  // A small lamp on a nightstand right against the bed, which hides all but its top.
  bedlamp(r, x, y, { room, lights, now }) {
    SUITES[room.bed].bedlamp(r, x, y, { on: lights.bedlamp > 0, now });
  },
  // Its head is against the left wall. Seen a little from above: the top of the mattress, then its side.
  bed(r, x, y, { room, now }) {
    SUITES[room.bed].bed(r, x, y, { on: false, now });
  },
  // Food above, and water below.
  bowls(r, x, y) {
    for (const [top, bowl, light, dark, content, shine] of [
      [y + 7, '#e2574f', '#f08a7c', '#b03f3f', '#8a5a34', '#b07a48'], [y + 19, '#5a8fd0', '#8ab8ea', '#4270ab', '#a8e4ff', '#e6faff'],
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
  // The Old Testament above and the New Testament below, one pixel wide each. A book fills with color as it is read. On top
  // are an open Bible and a candle.
  bible(r, x, y, { bible: { read, candle }, room, now }) {
    const suite = SUITES[room.books];
    suite.lowcase(r, x, y, { on: false, now });
    for (const top of [y - 2, y + 6]) r(suite.back, x + 2, top, 40, 6);
    BIBLE.forEach(({ group }, i) => {
      const old = i < OLD_TESTAMENT.length, { base, light } = BIBLE_COLORS[group];
      const left = x + 2 + (old ? i : i - OLD_TESTAMENT.length), bottom = y + (old ? 4 : 12);
      const high = 5 + (i * 7 % 5 < 3 ? 1 : 0), color = i % 2 ? base : light, full = read[i] > 0 ? Math.max(1, Math.floor(read[i] * high)) : 0;
      r(mix(suite.back, color, 0.24), left, bottom - high, 1, high);
      if (full) r(color, left, bottom - full, 1, full);
      if (read[i] === 1) r('#ffe39a', left, bottom - high + 1, 1, 1); // a gold band
    });
    r('#e0ae48', x + 35, y + 7, 1, 5);
    r('#e0ae48', x + 34, y + 8, 3, 1);
    r('rgba(20,16,30,.3)', x + 5, y - 5, 15, 1);
    r('#7d2a36', x + 4, y - 9, 15, 4);
    r('#d9c9a3', x + 5, y - 9, 13, 3);
    r('#f6ecd2', x + 5, y - 10, 6, 3);
    r('#f6ecd2', x + 12, y - 10, 6, 3);
    r('#a3987f', x + 6, y - 9, 4, 1);
    r('#a3987f', x + 13, y - 9, 4, 1);
    r('#c33d4b', x + 11, y - 10, 1, 6); // the ribbon
    if (now) paintBreath(r, x + 11, y - 10, now);
    r('#c98a2b', x + 35, y - 6, 5, 1);
    r('#f6ead0', x + 36, y - 11, 3, 5);
    r('#d3c09a', x + 38, y - 10, 1, 4);
    if (!candle) r('#3a2418', x + 37, y - 12, 1, 1);
    else {
      const high = 2 + Math.floor(now / 280) % 2;
      r('#ffb040', x + 36, y - 13, 3, 2);
      r('#ffb040', x + 37, y - 12 - high, 1, high);
      r('#fff3b8', x + 37, y - 13, 1, 2);
    }
  },
  // A board with the to-dos.
  board(r, x, y, { todos, room, now }) {
    const { board, noteShade } = SUITES[room.board];
    board(r, x, y, { on: false, now });
    paintNotes(r, x, y, todos, noteShade);
  },
  fridge(r, x, y, { room, now }) {
    SUITES[room.fridge].fridge(r, x, y, { on: false, now });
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
  if (outside === 'space') return VIEW_PAINT.space(r, sky, now); // no sky or weather there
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

// The window's frame and sill go with the wall.
const FRAMES: Partial<Record<WallId, [frame: string, sill: string]>> = { forest: ['#6b4c36', '#8b6646'], medieval: ['#4a3020', '#6b452c'], space: ['#c3cde0', '#eef2fa'] };

export const decor = {
  window(r: Rect, x: number, y: number, outside: ViewId, sky: Sky, now: number, wall: WallId = 'lavender') {
    const [frame, sill] = FRAMES[wall] ?? ['#7a4a2b', '#94603a'];
    r(frame, x, y, 44, 30);
    paintOutside((color, px, py, w, h) => r(color, x + 2 + px, y + 2 + py, w, h), outside, sky, now);
    r(frame, x + 21, y + 2, 2, 26);
    r(frame, x + 2, y + 14, 40, 2);
    r(sill, x - 2, y + 30, 48, 2);
  },
};
