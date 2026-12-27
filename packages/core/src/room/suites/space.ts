import type { Rect } from '../sprites';
import { dots, paintArm, paintRecord, paintScreen, placed, type Suite } from './suite';

// A spaceship: white hull, dark screens and light strips.
const HULL = '#dde4f1', WHITE = '#ffffff', GRAY = '#aab5cc', DARK = '#6d7893', NIGHT = '#1a1e36', DEEP = '#2b3154', CYAN = '#5fe6ff', DIM = '#2f8fae', VIOLET = '#a184ff', ORANGE = '#ff9a56';

const pulse = (now: number, offset = 0) => Math.sin(now / 900 + offset) > 0;
// White, with a shaded edge at the right and the bottom.
function hull(r: Rect, x: number, y: number, w: number, h: number) {
  r(DARK, x, y, w, h);
  r(HULL, x, y, w - 1, h - 1);
  r(WHITE, x, y, w - 1, 1);
}
const glow = (on: boolean) => (on ? '#c9f8ff' : '#7f93ad');

export const SPACE_AGE: Suite = {
  back: '#171b33', plank: '#46507c', bookend: [GRAY, WHITE], noteShade: '#10142a', light: '150,215,255',
  shelf: placed((r, { now }) => {
    hull(r, 0, -32, 48, 46);
    r(GRAY, 0, -27, 48, 1);
    r(DEEP, 2, -25, 44, 38);
    for (const y of [-12, 0]) { // a strip of light below each shelf
      r(HULL, 2, y - 1, 44, 1);
      r(CYAN, 3, y, 42, 1);
    }
    r(HULL, 1, 11, 46, 2);
    r(NIGHT, 4, 13, 40, 2);
    r(DIM, 6, 13, 36, 1);
    r(GRAY, 0, -30, 4, 1);
    r(GRAY, 44, -30, 4, 1);
    dots(r, ORANGE, [1, -22], [46, -22]);
    r(pulse(now) ? CYAN : DIM, 1, -8, 1, 3);
    r(pulse(now, 2) ? VIOLET : '#5a4a9c', 46, -8, 1, 3);
  }),
  // It floats.
  table: placed((r, { now }) => {
    r(`rgba(95,230,255,${pulse(now) ? '.34' : '.28'})`, 4, 12, 24, 2);
    r('rgba(95,230,255,.16)', 1, 11, 30, 4);
    r(DEEP, 9, 3, 14, 4);
    r(CYAN, 11, 7, 10, 1);
    r(DARK, 1, 1, 30, 2);
    r(DARK, 0, -5, 32, 7);
    r(HULL, 0, -5, 32, 5);
    r(WHITE, 1, -5, 30, 1);
    r(CYAN, 2, 0, 28, 1);
  }),
  lowcase: placed((r, { now }) => {
    hull(r, 0, -8, 44, 22);
    r(GRAY, 0, -4, 44, 1);
    r(CYAN, 2, 4, 40, 1);
    r(CYAN, 2, 12, 40, 1);
    r(NIGHT, 3, 14, 38, 1);
    r(pulse(now, 1) ? CYAN : DIM, 1, 0, 1, 3);
  }),
  desk: placed((r, { now }) => {
    r(GRAY, 2, 2, 3, 11);
    r(DARK, 4, 2, 1, 11);
    r(DARK, 0, 13, 7, 2);
    r(CYAN, 1, 13, 5, 1);
    // A computer in the side.
    hull(r, 31, 2, 16, 13);
    r(NIGHT, 33, 4, 11, 5);
    [2, 4, 1, 3, 2].forEach((height, i) => r(i % 2 ? VIOLET : CYAN, 34 + i * 2, 8 - Math.max(1, height - (pulse(now, i * 2) ? 1 : 0)), 1, Math.max(1, height - (pulse(now, i * 2) ? 1 : 0))));
    dots(r, ORANGE, [34, 11]);
    dots(r, pulse(now, 1) ? CYAN : DIM, [36, 11]);
    r(DARK, 39, 11, 5, 1);
    r(DARK, 0, -6, 48, 8);
    r(HULL, 0, -6, 48, 6);
    r(WHITE, 1, -6, 46, 1);
    r(GRAY, 36, -3, 10, 1);
    r(CYAN, 1, 0, 46, 1);
  }),
  // An orb over a stand.
  desklamp: placed((r, { on }) => {
    r('rgba(38,20,48,.26)', 6, -4, 7, 1);
    r(DARK, 5, -5, 8, 1);
    r(HULL, 6, -7, 6, 2);
    r(CYAN, 7, -8, 4, 1);
    r(glow(on), 7, -17, 4, 6);
    r(glow(on), 6, -16, 6, 4);
    r(on ? WHITE : GRAY, 7, -16, 2, 2);
    r(on ? VIOLET : DARK, 4, -14, 2, 1);
    r(on ? VIOLET : DARK, 12, -14, 2, 1);
  }),
  bedlamp: placed((r, { on }) => {
    hull(r, 4, 5, 13, 11);
    r(CYAN, 5, 8, 11, 1);
    r(glow(on), 8, 0, 4, 5);
    r(glow(on), 7, 1, 6, 3);
    r(on ? WHITE : GRAY, 8, 1, 2, 1);
    r(DARK, 7, 5, 6, 1);
  }),
  lamp: placed((r, { on }) => {
    r(DARK, 4, 12, 8, 2);
    r(HULL, 5, 12, 6, 1);
    r(GRAY, 7, -14, 2, 26);
    r(WHITE, 7, -14, 1, 26);
    r(on ? CYAN : DIM, 7, -4, 2, 10);
    r(glow(on), 4, -24, 8, 10);
    r(glow(on), 3, -22, 10, 6);
    r(on ? WHITE : GRAY, 5, -22, 3, 3);
    r(on ? VIOLET : DARK, 1, -19, 14, 1); // a ring, like a planet's
    r(on ? '#d3c5ff' : GRAY, 3, -18, 10, 1);
  }),
  // A sleeping pod.
  bed: placed((r, { now }) => {
    r('rgba(95,230,255,.2)', 3, 28, 42, 3);
    r(DARK, 2, 22, 44, 7);
    r(HULL, 2, 22, 43, 5);
    r(CYAN, 5, 25, 37, 1);
    dots(r, pulse(now) ? ORANGE : '#9c5f3c', [40, 23], [42, 23]);
    r('#cfd8ea', 4, -1, 40, 19);
    r(GRAY, 4, 18, 40, 4);
    r('#a3aec8', 6, 3, 10, 13);
    r('#eef3ff', 6, 2, 10, 12);
    r(CYAN, 6, 13, 10, 1);
    // A blanket with stars.
    r('#3a3f7d', 19, -1, 25, 19);
    r('#2a2e60', 19, 18, 25, 4);
    r('#6a62c4', 19, -1, 4, 19);
    r('#4f489e', 19, 18, 4, 4);
    dots(r, '#c9d2ff', [26, 2], [31, 6], [38, 1], [41, 7], [27, 11], [35, 12], [30, 16], [40, 15]);
    for (const [x, y] of [[35, 5], [25, 15]]) dots(r, '#ffe6a0', [x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
    hull(r, 0, -10, 4, 38);
    r(CYAN, 1, -7, 1, 14);
    hull(r, 44, -3, 3, 31);
    r(CYAN, 45, 0, 1, 10);
  }),
  // A screen.
  board: placed((r, { now }) => {
    hull(r, 0, 0, 34, 21);
    r(NIGHT, 2, 2, 30, 17);
    for (let y = 5; y < 19; y += 4) r('#232a4c', 2, y, 30, 1);
    for (let x = 6; x < 32; x += 5) r('#232a4c', x, 2, 1, 17);
    r(CYAN, 2, 2, 30, 1);
    dots(r, CYAN, [2, 3], [31, 3], [2, 18], [31, 18]);
    dots(r, pulse(now) ? CYAN : DIM, [16, 20], [17, 20]);
  }),
  // It makes any food, it says.
  fridge: placed((r, { now }) => {
    r(DARK, 5, 13, 4, 2);
    r(DARK, 23, 13, 4, 2);
    hull(r, 3, -27, 26, 40);
    r(WHITE, 4, -27, 24, 2);
    r(GRAY, 4, -25, 24, 1);
    r(GRAY, 4, -13, 24, 1);
    r(CYAN, 4, -12, 24, 1);
    // A window into the cold.
    r(NIGHT, 11, -23, 14, 8);
    r('#35588a', 12, -22, 12, 6);
    r('#8fdcf5', 13, -20, 2, 4);
    r('#ff9a7a', 16, -19, 3, 3);
    r('#a8e58a', 20, -21, 2, 5);
    r('rgba(255,255,255,.3)', 12, -22, 3, 1);
    r(DARK, 7, -22, 1, 6);
    r(DARK, 7, -8, 1, 9);
    r(NIGHT, 14, -8, 10, 8);
    r(CYAN, 15, -7, 5, 1);
    r(DIM, 15, -5, 7, 1);
    r(DIM, 15, -3, 4, 1);
    dots(r, pulse(now) ? ORANGE : '#9c5f3c', [22, -2]);
    r(GRAY, 10, 5, 14, 1);
    r(GRAY, 10, 7, 14, 1);
    r(GRAY, 10, 9, 14, 1);
  }),
  // The record is a hologram that floats over a projector.
  music: (rect, x, y, player) => {
    const r: Rect = (color, px, py, w, h) => rect(color, x + px, y + py, w, h);
    hull(r, 0, -1, 22, 14);
    r('rgba(95,230,255,.3)', 1, 13, 20, 2);
    r(NIGHT, 2, 2, 18, 9);
    paintScreen(r, 2, 2, player, ['#34507a', '#6a9cc4', CYAN]);
    r(DARK, 0, -4, 22, 3);
    r(HULL, 1, -4, 20, 2);
    r(player.on ? CYAN : DIM, 4, -4, 9, 1);
    r(`rgba(95,230,255,${player.on ? '.3' : '.14'})`, 3, -10, 11, 6);
    paintRecord(r, 2, -12, player, ['#4a44a0', CYAN, ORANGE, WHITE]);
    r(GRAY, 18, -12, 2, 8);
    r(WHITE, 18, -12, 1, 8);
    paintArm(r, 0, -1, player, WHITE);
    r(player.on ? ORANGE : '#9c5f3c', 18, -13, 2, 1);
  },
};
