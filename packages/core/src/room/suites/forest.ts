import type { Rect } from '../sprites';
import { dots, paintArm, paintRecord, paintScreen, placed, type Suite } from './suite';

// Grown rather than built: bark, moss, mushrooms and leaves.
const BARK = '#6b4c36', LIGHT = '#8b6646', DARK = '#46301f', WOOD = '#d0a56e', RING = '#ad8250', MOSS = '#6f9a4a', SUN = '#9cc466', SHADE = '#4a7038';
const RED = '#d2553f', PINK = '#ee8468', CREAM = '#fff0d8';

// Moss that hangs down from an edge in uneven tufts.
function moss(r: Rect, x: number, y: number, w: number) {
  r(MOSS, x, y, w, 2);
  r(SUN, x, y, w, 1);
  for (let i = 0; i < w; i += 5) r(MOSS, x + i, y + 2, Math.min(w - i, 2 + i % 2), 1 + i % 3 % 2);
}
function mushroom(r: Rect, x: number, y: number) { // 5 wide, standing on y
  r(CREAM, x + 2, y - 2, 1, 2);
  r(RED, x, y - 4, 5, 2);
  r(RED, x + 1, y - 5, 3, 1);
  dots(r, CREAM, [x + 1, y - 4], [x + 3, y - 5]);
}
// A big mushroom's cap that shines when the lamp is on.
function cap(r: Rect, x: number, y: number, w: number, on: boolean) {
  const red = on ? '#f2694a' : '#b8493a', top = on ? '#ff9670' : '#cf6450';
  r(top, x + 2, y, w - 4, 1);
  r(red, x + 1, y + 1, w - 2, 1);
  r(red, x, y + 2, w, 2);
  r(on ? '#fff0b4' : '#cbb58f', x + 1, y + 4, w - 2, 1);
  dots(r, on ? '#fff8dc' : '#e6d3b4', [x + 2, y + 2], [x + w - 4, y + 1], [x + w - 2, y + 3]);
}

export const FOREST: Suite = {
  back: '#2b2119', plank: '#5a7a3c', bookend: [BARK, LIGHT], noteShade: '#4c6a3a', light: '255,205,125',
  // A hollow trunk.
  shelf: placed(r => {
    r(DARK, 0, -26, 48, 41);
    r(BARK, 1, -26, 46, 38);
    for (const x of [0, 45]) {
      r(BARK, x, -26, 3, 39);
      r(LIGHT, x + 1, -24, 1, 11);
      r(DARK, x + 2, -14, 1, 9);
      r(LIGHT, x, -8, 1, 12);
      r(DARK, x + 1, 2, 1, 8);
    }
    r(BARK, 0, 12, 48, 3);
    r('#2b2119', 9, 13, 30, 2); // between its roots
    r(LIGHT, 2, 12, 6, 1);
    r(LIGHT, 40, 12, 6, 1);
    r(SHADE, 0, -32, 48, 6); // its top
    r(MOSS, 1, -32, 46, 4);
    for (let x = 2; x < 46; x += 7) r(SUN, x, -31 + x % 3, 3, 1);
    moss(r, 0, -28, 48);
    r(SHADE, 1, -20, 1, 9); // ivy
    dots(r, SUN, [0, -19], [2, -17], [0, -15], [2, -12]);
    r(SHADE, 46, -24, 1, 14);
    dots(r, SUN, [47, -22], [45, -20], [47, -17], [45, -14], [46, -10]);
    mushroom(r, 1, 13);
  }),
  // A log, cut flat.
  table: placed(r => {
    r(DARK, 3, 2, 5, 13);
    r(DARK, 24, 2, 5, 13);
    r(BARK, 3, 2, 3, 13);
    r(BARK, 24, 2, 3, 13);
    r(BARK, 0, -2, 32, 6);
    r(DARK, 0, 3, 32, 1);
    for (const x of [5, 13, 20, 27]) r(LIGHT, x, 0, 3, 1);
    r(WOOD, 0, -5, 32, 4);
    r('#e2bd86', 0, -5, 32, 1);
    r(RING, 6, -3, 9, 1);
    r(RING, 19, -2, 8, 1);
    moss(r, 0, 1, 7);
    mushroom(r, 27, 14);
  }),
  lowcase: placed(r => {
    r(DARK, 0, -4, 44, 19);
    r(BARK, 1, -4, 42, 18);
    r(LIGHT, 0, 0, 1, 8);
    r(LIGHT, 43, 3, 1, 9);
    r(WOOD, 0, -8, 44, 4);
    r('#e2bd86', 0, -8, 44, 1);
    r(RING, 24, -6, 9, 1);
    r(LIGHT, 2, 4, 40, 1);
    r(LIGHT, 2, 12, 40, 1);
    r(MOSS, 0, -4, 44, 1);
    for (let x = 0; x < 44; x += 6) r(SUN, x, -4, 3, 1);
    r('#2b2119', 6, 14, 32, 1);
    mushroom(r, 0, 15);
  }),
  desk: placed(r => {
    r(BARK, 1, 2, 5, 13);
    r(LIGHT, 2, 3, 1, 10);
    r(DARK, 5, 2, 1, 13);
    r(BARK, 0, 13, 7, 2);
    // A stump with two drawers.
    r(BARK, 31, 2, 16, 13);
    r(DARK, 46, 2, 1, 13);
    r(LIGHT, 31, 3, 1, 11);
    for (const y of [4, 9]) {
      r(DARK, 33, y, 12, 4);
      r(LIGHT, 33, y, 12, 3);
      r(RED, 38, y + 1, 2, 1);
    }
    r(BARK, 0, -2, 48, 4);
    r(DARK, 0, 1, 48, 1);
    r(WOOD, 0, -6, 48, 6);
    r('#e2bd86', 0, -6, 48, 1);
    r(RING, 35, -4, 9, 1);
    r(RING, 37, -2, 6, 1);
    r(RING, 1, -2, 9, 1);
    moss(r, 20, 0, 11);
    r('rgba(20,16,30,.25)', 1, 2, 5, 1);
    mushroom(r, 8, 15);
  }),
  desklamp: placed((r, { on }) => {
    r('rgba(38,20,48,.26)', 6, -4, 7, 1);
    r(SHADE, 5, -5, 7, 1);
    r(CREAM, 8, -14, 2, 9);
    r('#d8c3a0', 9, -13, 1, 8);
    cap(r, 4, -18, 10, on);
  }),
  bedlamp: placed((r, { on }) => {
    r(BARK, 4, 6, 13, 10);
    r(LIGHT, 5, 8, 1, 7);
    r(DARK, 16, 6, 1, 10);
    r(WOOD, 4, 5, 13, 2);
    r(RING, 7, 6, 6, 1);
    r(CREAM, 9, 4, 2, 5);
    cap(r, 5, 0, 10, on);
  }),
  // A branch with a leaf for its shade.
  lamp: placed((r, { on }) => {
    r(DARK, 4, 12, 8, 2);
    r(MOSS, 5, 12, 6, 1);
    r(BARK, 7, -14, 2, 26);
    r(LIGHT, 7, -10, 1, 20);
    r(BARK, 9, -3, 2, 1);
    r(MOSS, 10, -5, 3, 2);
    r(SHADE, 5, 4, 2, 2);
    cap(r, 2, -20, 12, on);
    r(on ? '#ff9670' : '#cf6450', 5, -22, 6, 2);
    r(on ? '#f2694a' : '#b8493a', 3, -20, 10, 2);
    dots(r, on ? '#fff8dc' : '#e6d3b4', [6, -21], [10, -19]);
    r(on ? '#fff0b4' : '#cbb58f', 4, -15, 8, 1);
  }),
  // Logs, with a blanket of leaves.
  bed: placed(r => {
    r(DARK, 1, 27, 3, 4);
    r(DARK, 43, 27, 3, 4);
    r(BARK, 3, 23, 42, 6);
    r(LIGHT, 3, 24, 42, 1);
    r(DARK, 3, 28, 42, 1);
    r('#efe6cb', 4, -1, 40, 19);
    r('#cdc19c', 4, 18, 40, 5);
    r('#d8cda8', 6, 3, 10, 13);
    r('#fffaf0', 6, 2, 10, 12);
    r(MOSS, 19, -1, 25, 19);
    r(SHADE, 19, 18, 25, 5);
    r(SUN, 19, -1, 4, 19);
    r(MOSS, 19, 18, 4, 5);
    for (const [x, y] of [[25, 2], [32, 0], [39, 3], [28, 8], [36, 9], [25, 14], [32, 14], [40, 15]]) {
      r('#84b058', x, y, 3, 1);
      r('#84b058', x + 1, y + 1, 1, 1);
    }
    for (let x = 20; x < 44; x += 4) r(MOSS, x, 22, 2, 2); // its uneven edge
    r(BARK, 0, -10, 4, 39);
    r(LIGHT, 1, -8, 1, 23);
    r(DARK, 3, -9, 1, 38);
    r(WOOD, 0, -11, 4, 2);
    r(BARK, 44, -3, 3, 32);
    r(LIGHT, 44, -1, 1, 20);
    r(WOOD, 44, -4, 3, 2);
    moss(r, 0, 5, 4);
    mushroom(r, 38, 29);
  }),
  // Bark around moss.
  board: placed(r => {
    r(DARK, 0, 0, 34, 21);
    r(BARK, 0, 0, 34, 20);
    for (const x of [3, 12, 24]) {
      r(LIGHT, x, 0, 6, 1);
      r(LIGHT, x + 2, 19, 5, 1);
    }
    r('#86a860', 2, 2, 30, 17);
    r('#4c6a3a', 2, 2, 30, 1);
    dots(r, '#9bbb74', [5, 6], [12, 5], [22, 4], [30, 9], [3, 15], [9, 11], [13, 17], [17, 9], [21, 13], [26, 7], [30, 17]);
    for (const [x, y] of [[0, 0], [31, 0], [0, 17], [31, 17]]) { // leaves at the corners
      r(MOSS, x, y, 3, 3);
      r(SUN, x + 1, y, 1, 2);
    }
  }),
  // A cold cupboard in a tree.
  fridge: placed(r => {
    r(DARK, 3, 12, 6, 3);
    r(DARK, 23, 12, 6, 3);
    r(BARK, 4, 12, 4, 3);
    r(BARK, 24, 12, 4, 3);
    r(BARK, 3, -26, 26, 39);
    r(DARK, 28, -25, 1, 38);
    r('#a8794e', 5, -22, 21, 9);
    r('#a8794e', 5, -10, 21, 21);
    for (const x of [10, 16, 22]) {
      r('#8d6440', x, -22, 1, 9);
      r('#8d6440', x, -10, 1, 21);
    }
    r('#c59462', 5, -22, 21, 1);
    r('#c59462', 5, -10, 21, 1);
    r(DARK, 5, -13, 22, 1);
    r(DARK, 5, 11, 22, 1);
    r(SHADE, 3, -28, 26, 4);
    r(MOSS, 5, -29, 21, 3);
    r(SUN, 8, -29, 5, 1);
    r(SUN, 19, -28, 4, 1);
    moss(r, 3, -25, 26);
    r(CREAM, 7, -19, 1, 4);
    r(CREAM, 7, -6, 1, 7);
    r(CREAM, 14, -6, 7, 8);
    r(RED, 17, -7, 2, 2);
    r('#b9a98f', 15, -3, 5, 1);
    r('#b9a98f', 15, -1, 4, 1);
    dots(r, '#ffd76a', [23, -4], [22, -3], [24, -3], [23, -2]); // a flower
    dots(r, '#ffffff', [23, -3]);
  }),
  // On a stump, with a flower for its horn.
  music: (rect, x, y, player) => {
    const r: Rect = (color, px, py, w, h) => rect(color, x + px, y + py, w, h);
    r(BARK, 0, -1, 22, 15);
    r(LIGHT, 1, 0, 1, 13);
    r(DARK, 21, -1, 1, 15);
    r(BARK, -1, 12, 5, 3);
    r(BARK, 18, 12, 4, 3);
    r('#1d1a12', 2, 2, 18, 9);
    paintScreen(r, 2, 2, player, ['#4a5538', '#8a9f62', '#d6f07a']);
    r(BARK, 0, -5, 22, 4);
    r(DARK, 0, -2, 22, 1);
    r(WOOD, 0, -12, 22, 8);
    r('#e2bd86', 0, -12, 22, 1);
    moss(r, 0, -4, 9);
    paintRecord(r, 2, -11, player, ['#3a2a1e', '#7a5c40', RED, CREAM]);
    paintArm(r, 0, 0, player, SHADE);
    r(SHADE, 19, -16, 1, 6); // the stalk
    r(MOSS, 20, -13, 2, 1);
    for (const [px, py, w, h] of [[14, -21, 7, 4], [15, -22, 5, 6]]) r('#f0b63f', px, py, w, h);
    r('#ffd978', 15, -21, 2, 2);
    r('#a8662a', 16, -20, 3, 2);
    mushroom(r, 0, 15);
  },
};
