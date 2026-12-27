import type { Rect } from '../sprites';
import { dots, paintArm, paintRecord, paintScreen, placed, type Suite } from './suite';

// Heavy dark oak with iron, red cloth and candles.
const OAK = '#5d3d28', LIGHT = '#7d5638', DARK = '#382317', IRON = '#4b4d5a', SHINE = '#858999', BLACK = '#2b2c36', GOLD = '#e0ae48', RED = '#a8343a', DEEP = '#74222c', WAX = '#f6ead0';

// An iron band with nails.
function band(r: Rect, x: number, y: number, w: number) {
  r(IRON, x, y, w, 2);
  r(BLACK, x, y + 1, w, 1);
  for (let i = 1; i < w; i += 6) r(SHINE, x + i, y, 1, 1);
}
function candle(r: Rect, x: number, y: number, height: number, on: boolean, now: number) { // 2 wide, standing on y
  r(WAX, x, y - height, 2, height);
  r('#d6c4a0', x + 1, y - height + 1, 1, height - 1);
  if (!on) return r(BLACK, x, y - height - 1, 1, 1);
  const high = 3 + Math.floor(now / 260 + x) % 2;
  r('#ffb040', x, y - height - high, 2, high);
  r('#fff3b8', x, y - height - 2, 1, 2);
}

export const MEDIEVAL: Suite = {
  back: '#1f140e', plank: '#4d3120', bookend: [IRON, SHINE], noteShade: '#a98d5c', light: '255,178,92',
  shelf: placed(r => {
    r(DARK, 0, -26, 48, 41);
    r(OAK, 1, -25, 46, 38);
    r(LIGHT, 1, -25, 1, 37);
    r(LIGHT, 45, -25, 1, 37);
    r(OAK, 0, -32, 48, 6);
    r(LIGHT, 0, -32, 48, 1);
    r(LIGHT, 0, -27, 48, 1);
    // Battlements along the top edge.
    for (let x = 0; x < 48; x += 8) r(DARK, x + 5, -27, 3, 2);
    for (const y of [-13, -1]) band(r, 0, y, 48);
    r(DARK, 1, 11, 46, 4);
    r(LIGHT, 1, 11, 46, 1);
    for (const x of [1, 41]) {
      r(IRON, x, 12, 6, 3);
      r(SHINE, x + 1, 12, 1, 1);
    }
    r(GOLD, 23, 12, 2, 2);
  }),
  // A trestle table with a red runner.
  table: placed(r => {
    r(DARK, 3, 2, 4, 13);
    r(DARK, 25, 2, 4, 13);
    r(OAK, 3, 2, 2, 13);
    r(OAK, 25, 2, 2, 13);
    r(OAK, 1, 13, 8, 2);
    r(OAK, 23, 13, 8, 2);
    r(OAK, 7, 8, 18, 2);
    r(LIGHT, 7, 8, 18, 1);
    r(DARK, 0, -5, 32, 7);
    r(LIGHT, 0, -5, 32, 5);
    r('#94694a', 0, -5, 32, 1);
    r(RED, 11, -5, 10, 9);
    r(DEEP, 11, 0, 10, 4);
    r(GOLD, 11, 3, 10, 1);
    dots(r, GOLD, [11, 4], [14, 4], [17, 4], [20, 4]);
  }),
  lowcase: placed(r => {
    r(DARK, 0, -4, 44, 19);
    r(OAK, 1, -3, 42, 17);
    r(LIGHT, 0, -8, 44, 4);
    r('#94694a', 0, -8, 44, 1);
    band(r, 0, -4, 44);
    r(LIGHT, 2, 4, 40, 1);
    r(LIGHT, 2, 12, 40, 1);
    for (const x of [0, 38]) {
      r(IRON, x, 12, 6, 3);
      r(SHINE, x + 1, 12, 1, 1);
    }
  }),
  desk: placed(r => {
    r(DARK, 1, 2, 5, 13);
    r(OAK, 1, 2, 3, 13);
    r(OAK, 0, 13, 7, 2);
    // A chest with two drawers.
    r(DARK, 31, 2, 16, 13);
    r(OAK, 32, 3, 14, 5);
    r(OAK, 32, 9, 14, 5);
    r(LIGHT, 32, 3, 14, 1);
    r(LIGHT, 32, 9, 14, 1);
    for (const x of [32, 44]) r(IRON, x, 3, 2, 11);
    for (const y of [5, 11]) {
      r(GOLD, 38, y, 2, 1);
      r(BLACK, 38, y + 1, 2, 1);
    }
    r(DARK, 0, -6, 48, 8);
    r(LIGHT, 0, -6, 48, 6);
    r('#94694a', 0, -6, 48, 1);
    r(OAK, 1, -3, 9, 1);
    r(OAK, 35, -3, 12, 1);
    band(r, 0, 0, 48);
    r('rgba(20,16,30,.3)', 1, 2, 5, 1);
  }),
  desklamp: placed((r, { on, now }) => {
    r('rgba(38,20,48,.26)', 5, -4, 9, 1);
    r(BLACK, 6, -5, 6, 1);
    r(IRON, 8, -10, 2, 5);
    r(IRON, 4, -10, 10, 1);
    r(SHINE, 4, -11, 2, 1);
    r(SHINE, 12, -11, 2, 1);
    candle(r, 4, -11, 3, on, now);
    candle(r, 8, -10, 5, on, now + 400);
    candle(r, 12, -11, 3, on, now + 800);
  }),
  bedlamp: placed((r, { on, now }) => {
    r(OAK, 4, 5, 13, 11);
    r(LIGHT, 4, 5, 13, 1);
    r(DARK, 16, 6, 1, 10);
    r(IRON, 4, 9, 13, 1);
    r(GOLD, 7, 6, 7, 1);
    r(IRON, 9, 5, 3, 1);
    candle(r, 9, 6, 3, on, now);
  }),
  // A candle stand.
  lamp: placed((r, { on, now }) => {
    r(BLACK, 4, 12, 8, 2);
    r(IRON, 5, 11, 6, 1);
    r(IRON, 7, -14, 2, 25);
    r(SHINE, 7, -13, 1, 23);
    r(GOLD, 6, -4, 4, 1);
    r(GOLD, 6, 5, 4, 1);
    r(IRON, 2, -15, 12, 2);
    r(SHINE, 2, -15, 12, 1);
    r(IRON, 2, -17, 1, 2);
    r(IRON, 13, -17, 1, 2);
    candle(r, 3, -15, 4, on, now);
    candle(r, 7, -15, 6, on, now + 300);
    candle(r, 11, -15, 4, on, now + 700);
  }),
  // Fit for a king: posts with gold knobs, and a red blanket with a gold edge.
  bed: placed(r => {
    r(DARK, 1, 28, 3, 3);
    r(DARK, 43, 28, 3, 3);
    r(OAK, 3, 23, 42, 6);
    r(LIGHT, 3, 23, 42, 1);
    band(r, 3, 26, 42);
    r('#efe4cc', 4, -1, 40, 19);
    r('#c9b896', 4, 18, 40, 5);
    r('#d5c6a6', 6, 3, 10, 13);
    r('#fff8e8', 6, 2, 10, 12);
    r(GOLD, 6, 2, 10, 1);
    r(GOLD, 6, 13, 10, 1);
    r(RED, 19, -1, 25, 19);
    r(DEEP, 19, 18, 25, 5);
    r('#c4484a', 19, -1, 4, 19);
    r(RED, 19, 18, 4, 5);
    r(GOLD, 23, -1, 1, 23);
    r(GOLD, 19, 22, 25, 1);
    for (const [x, y] of [[28, 3], [37, 3], [32, 8], [41, 8], [28, 13], [37, 13]]) dots(r, GOLD, [x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]);
    r(DARK, 0, -10, 4, 39);
    r(OAK, 0, -10, 3, 37);
    r(LIGHT, 0, -9, 1, 34);
    r(GOLD, 0, -12, 4, 2);
    r('#fbdc8c', 1, -12, 1, 1);
    r(DARK, 44, -3, 3, 32);
    r(OAK, 44, -3, 2, 30);
    r(GOLD, 44, -5, 3, 2);
    r('#fbdc8c', 44, -5, 1, 1);
  }),
  // Parchment on a wooden notice board.
  board: placed(r => {
    r(DARK, 0, 0, 34, 21);
    r(OAK, 0, 0, 34, 20);
    r(LIGHT, 0, 0, 34, 1);
    r('#cdb37e', 2, 2, 30, 17);
    r('#a98d5c', 2, 2, 30, 1);
    r('#bda26d', 2, 18, 30, 1);
    dots(r, '#dcc592', [5, 6], [12, 5], [22, 4], [30, 9], [3, 15], [9, 11], [13, 17], [17, 9], [21, 13], [26, 7], [30, 17]);
    for (const [x, y] of [[0, 0], [30, 0], [0, 17], [30, 17]]) { // iron corners
      r(IRON, x, y, 4, 3);
      r(SHINE, x + 1, y + 1, 1, 1);
    }
  }),
  // An iron-bound larder.
  fridge: placed(r => {
    r(DARK, 4, 13, 4, 2);
    r(DARK, 24, 13, 4, 2);
    r(DARK, 3, -27, 26, 40);
    r(LIGHT, 3, -27, 26, 3);
    r('#94694a', 3, -27, 26, 1);
    r(OAK, 4, -24, 23, 11);
    r(OAK, 4, -11, 23, 23);
    for (const x of [9, 15, 21]) {
      r(DARK, x, -24, 1, 11);
      r(DARK, x, -11, 1, 23);
    }
    r(LIGHT, 4, -24, 1, 11);
    r(LIGHT, 4, -11, 1, 23);
    band(r, 4, -22, 23);
    band(r, 4, -9, 23);
    band(r, 4, 8, 23);
    for (const y of [-18, -4]) { // ring handles
      r(SHINE, 6, y, 3, 1);
      r(SHINE, 6, y + 1, 1, 2);
      r(SHINE, 8, y + 1, 1, 2);
      r(IRON, 6, y + 3, 3, 1);
    }
    r('#ead9ae', 14, -5, 7, 8); // a sealed letter
    r('#a98d5c', 15, -3, 5, 1);
    r('#a98d5c', 15, -1, 4, 1);
    r(RED, 18, 1, 2, 2);
    r(GOLD, 23, -4, 2, 2);
  }),
  // On a chest, with a brass horn.
  music: (rect, x, y, player) => {
    const r: Rect = (color, px, py, w, h) => rect(color, x + px, y + py, w, h);
    r(DARK, 0, -1, 22, 14);
    r(OAK, 1, 0, 20, 12);
    r(LIGHT, 1, 0, 20, 1);
    r(DARK, 1, 13, 3, 2);
    r(DARK, 18, 13, 3, 2);
    r('#1a120d', 2, 2, 18, 9);
    paintScreen(r, 2, 2, player, ['#5c4a2e', '#a88a50', '#ffc45c']);
    for (const px of [0, 20]) for (const py of [0, 10]) {
      r(IRON, px, py, 2, 3);
      r(SHINE, px, py, 1, 1);
    }
    r(LIGHT, 0, -12, 22, 7);
    r('#94694a', 0, -12, 22, 1);
    r(OAK, 0, -5, 22, 4);
    r(GOLD, 0, -5, 22, 1);
    paintRecord(r, 2, -11, player, ['#1c1512', '#5c4a3c', RED, GOLD]);
    paintArm(r, 0, 0, player, '#fbdc8c');
    r('#a87a2c', 19, -15, 2, 5);
    r('#a87a2c', 17, -16, 3, 2);
    for (const [px, py, h] of [[17, -18, 4], [15, -20, 7], [13, -22, 10]]) r(GOLD, px, py, 2, h);
    r('#fbdc8c', 13, -22, 1, 10);
    r('#8a6120', 14, -20, 1, 6);
  },
};
