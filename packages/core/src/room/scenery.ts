import { mix, type Sky } from './light';
import type { Rect } from './sprites';

// What is outside the window, below the sky, in pixels from the view's top left. The window's bars hide columns 19 and 20
// and row 12.
export const VIEW_W = 40, VIEW_H = 26;

type Scenery = (r: Rect, sky: Sky, now: number) => void;

const LIT = '#ffd27a';
// A color by day that turns into another at night.
const shades = ({ dark }: Sky) => (day: string, night: string) => mix(day, night, dark);
// Someone is at home, and sometimes goes to another room.
const isLit = ({ dark }: Sky, now: number, i: number) => dark > 0.5 && Math.sin(now / 9000 + i * 2.4) > -0.7;

function peak(r: Rect, x: number, top: number, slope: number, color: string, shadow: string, snow?: [string, string]) {
  for (let y = top; y < VIEW_H; y++) {
    const half = Math.floor((y - top) * slope), white = snow && y < top + 4;
    r(white ? snow[0] : color, x - half, y, half + 1, 1);
    // The snow ends in an uneven line on the shaded side.
    r(white && y < top + 3 ? snow[1] : shadow, x + 1, y, half + 1, 1);
  }
}

function pine(r: Rect, x: number, bottom: number, height: number, color: string) {
  for (let i = 0; i < height; i++) {
    const half = i === 0 ? 0 : i % 2 ? 1 : Math.min(2, Math.floor(i / 2));
    r(color, x - half, bottom - height + i, half * 2 + 1, 1);
  }
}

export const VIEW_PAINT = {
  rural(r, sky, now) {
    const c = shades(sky);
    r(c('#a3c9a0', '#22324a'), 0, 20, 14, 6);
    r(c('#a3c9a0', '#22324a'), 22, 19, 18, 7);
    [{ x: 5, y: 19 }, { x: 28, y: 20 }, { x: 34, y: 19 }].forEach(({ x, y }, i) => {
      r(c('#c98f72', '#2a2f4c'), x, y, 4, 3);
      r(c('#8f5148', '#1d2140'), x, y - 1, 4, 1);
      if (isLit(sky, now, i)) r(LIT, x + 1 + i % 2, y + 1, 1, 1);
    });
    const hill = c('#7fb069', '#1c2f3c');
    r(hill, 0, 22, VIEW_W, 4);
    r(hill, 8, 21, 16, 1);
    // A tree, with its crown in the wind.
    const sway = Math.round(Math.sin(now / 1600) * 0.8);
    r(c('#7a4a2b', '#1a1c2c'), 15, 19, 1, 4);
    r(c('#5d9150', '#15262f'), 13, 17, 5, 3);
    r(c('#5d9150', '#15262f'), 14 + sway, 15, 3, 2);
  },

  suburban(r, sky, now) {
    const c = shades(sky);
    // Trees behind the houses.
    for (const [x, y, w] of [[0, 15, 3], [9, 14, 4], [23, 15, 3], [33, 14, 4]]) {
      r(c('#6fa05c', '#182b34'), x, y, w, 7);
      r(c('#6fa05c', '#182b34'), x - 1, y + 1, w + 2, 4);
    }
    const walls: [string, string][] = [['#f0e2c4', '#3a3d5c'], ['#a9c4d6', '#303a5a'], ['#e8b9a0', '#3a3452']];
    [2, 11, 25].forEach((x, i) => {
      for (let y = 0; y < 3; y++) r(c('#8a4b45', '#201f3a'), x + 2 - y, 14 + y, 4 + y * 2, 1);
      r(c('#6d5a58', '#1a1a30'), x + 5, 13, 1, 2); // chimney
      r(c(...walls[i]), x + 1, 17, 6, 5);
      r(isLit(sky, now, i) ? LIT : c('#6f8fae', '#1c2140'), x + 2, 18, 2, 2);
      r(c('#7a4a2b', '#1c1a2e'), x + 5, 19, 1, 3);
    });
    r(c('#8fc070', '#1e3340'), 0, 22, VIEW_W, 2);
    for (let x = 34; x < VIEW_W; x += 2) r(c('#f4f1ea', '#4a5078'), x, 20, 1, 3);
    r(c('#f4f1ea', '#4a5078'), 34, 21, 6, 1);
    r(c('#77788a', '#1a1c30'), 0, 24, VIEW_W, 2);
    // A car drives by now and then.
    const x = Math.round(now % 24_000 / 6000 * 50) - 7;
    if (x < VIEW_W) {
      r(c('#d9564a', '#5a2c48'), x, 23, 6, 2);
      r(c('#bfe0ee', '#39406a'), x + 1, 22, 3, 1);
      r('#1d1830', x + 1, 25, 1, 1);
      r('#1d1830', x + 4, 25, 1, 1);
      if (sky.dark > 0.5) r('#fff2b0', x + 6, 24, 2, 1);
    }
  },

  farm(r, sky, now) {
    const c = shades(sky);
    r(c('#a9cc8e', '#21344a'), 0, 18, VIEW_W, 3);
    r(c('#a9cc8e', '#21344a'), 22, 17, 14, 1);
    // A silo and a barn.
    r(c('#c9ccd6', '#3a4060'), 2, 11, 3, 9);
    r(c('#9a9fb0', '#2b3050'), 4, 11, 1, 9);
    r(c('#8f94a8', '#272b48'), 2, 10, 3, 1);
    for (let y = 0; y < 3; y++) r(c('#6b3a38', '#1b1a32'), 8 - y, 12 + y, 4 + y * 2, 1);
    r(c('#c0453c', '#3a2442'), 6, 15, 8, 6);
    r(c('#f4e4d4', '#555078'), 8, 17, 4, 4);
    r(c('#8c2f2c', '#2a1a34'), 9, 18, 2, 3);
    r(isLit(sky, now, 1) ? LIT : c('#f4e4d4', '#555078'), 9, 14, 2, 1);
    // A windmill that turns slowly.
    r(c('#e8dcc4', '#444a70'), 32, 13, 2, 7);
    r(c('#e8dcc4', '#444a70'), 31, 17, 4, 3);
    for (let blade = 0; blade < 4; blade++) {
      const angle = now / 2200 + 0.4 + blade * Math.PI / 2;
      for (let d = 1; d <= 5; d++) r(c('#8a6248', '#8088b0'), Math.round(32.5 + Math.cos(angle) * d), Math.round(12.5 + Math.sin(angle) * d), 1, 1);
    }
    // Rows of crops, and a cow that wanders by day.
    for (let y = 21; y < VIEW_H; y++) r(y % 2 ? c('#d9b860', '#2f3448') : c('#b08c42', '#252a3e'), 0, y, VIEW_W, 1);
    r(c('#8fbf6c', '#1e3340'), 16, 20, 14, 3);
    if (sky.dark < 0.5) {
      const x = 22 + Math.round(Math.sin(now / 7000) * 2);
      r('#f8f4ec', x, 19, 4, 2);
      r('#3b3440', x + 1, 19, 1, 1);
      r('#3b3440', x + 4, Math.sin(now / 2500) > 0 ? 18 : 20, 1, 2);
      r('#3b3440', x, 21, 1, 1);
      r('#3b3440', x + 3, 21, 1, 1);
    }
  },

  mountains(r, sky, now) {
    const c = shades(sky);
    const snow: [string, string] = [c('#ffffff', '#8c98cc'), c('#cfdcf0', '#5f6ba4')];
    peak(r, 30, 9, 1.1, c('#93a7c8', '#2c3660'), c('#7d91b6', '#252e54'), snow);
    peak(r, 2, 11, 1, c('#93a7c8', '#2c3660'), c('#7d91b6', '#252e54'), snow);
    peak(r, 13, 5, 0.9, c('#7389ae', '#28315a'), c('#5c7198', '#1f274a'), snow);
    // A lake that glitters, between the pines.
    r(c('#6fb0d4', '#22305c'), 0, 22, VIEW_W, 4);
    for (let i = 0; i < 5; i++) {
      if (Math.sin(now / 1100 + i * 2) > 0) r(c('#c8ecf8', '#7f92d0'), 10 + i * 5, 23 + i % 2, 2, 1);
    }
    const green = c('#3f7050', '#13242e');
    r(green, 0, 21, 9, 5);
    r(green, 9, 22, 2, 4);
    r(green, 31, 21, 9, 5);
    r(green, 22, 23, 9, 3);
    r(green, 29, 22, 2, 4);
    for (const [x, bottom, height] of [[1, 22, 7], [5, 22, 9], [9, 23, 5], [31, 23, 5], [34, 22, 8], [38, 22, 6]]) pine(r, x, bottom, height, green);
    // A cabin at the lake, with smoke from its chimney.
    r(c('#8a5a3a', '#2c2438'), 24, 20, 4, 3);
    r(c('#5f3a28', '#1c1828'), 23, 19, 6, 1);
    r(c('#5f3a28', '#1c1828'), 24, 18, 4, 1);
    if (isLit(sky, now, 2)) r(LIT, 25, 21, 1, 1);
    for (let i = 0; i < 3; i++) {
      const t = (now / 5000 + i / 3) % 1;
      r(`rgba(235,238,250,${0.5 * (1 - t)})`, Math.round(27 + t * 3), Math.round(17 - t * 6), 1, 1);
    }
  },

  city(r, sky, now) {
    const c = shades(sky);
    for (const [x, y, w] of [[0, 13, 5], [7, 9, 4], [14, 11, 5], [22, 8, 4], [28, 12, 5], [35, 10, 5]]) r(c('#a9b8d0', '#252c54'), x, y, w, VIEW_H - y);
    const towers: [number, number, number, string, string][] = [
      [2, 10, 6, '#7f8fae', '#1a1f40'], [9, 14, 5, '#b08a80', '#221c3a'], [14, 7, 5, '#6f86a8', '#171c3c'],
      [21, 13, 6, '#9a93ac', '#1f1c3c'], [28, 6, 5, '#7890b0', '#181e40'], [34, 14, 6, '#b59a86', '#241f3c'],
    ];
    towers.forEach(([x, y, w, day, night], t) => {
      r(c(day, night), x, y, w, VIEW_H - y);
      r(c(mix(day, '#000000', 0.18), night), x + w - 1, y, 1, VIEW_H - y);
      for (let wy = y + 2; wy < VIEW_H - 2; wy += 2) for (let wx = x + 1; wx < x + w - 1; wx += 2) {
        // Each window has its own rhythm, and about half are lit at night.
        const on = sky.dark > 0.5 && Math.sin(now / 14_000 + wx * 5.3 + wy * 3.1 + t) > 0;
        r(on ? LIT : c('#d4e6f2', '#2a315c'), wx, wy, 1, 1);
      }
    });
    // An antenna with a light that blinks at night.
    r(c('#5f7090', '#2c3358'), 30, 2, 1, 4);
    if (sky.dark > 0.5 && now % 2000 < 1000) r('#ff5a5a', 30, 1, 1, 1);
    r(c('#5b6078', '#10132a'), 0, 24, VIEW_W, 2);
    for (const [speed, start, y] of [[7000, 0, 24], [9500, 0.5, 25]]) {
      const x = Math.round((now / speed + start) % 1 * (VIEW_W + 4)) - 3;
      r(sky.dark > 0.5 ? '#fff2b0' : '#f2c14e', x, y, 2, 1);
    }
  },

  forest(r, sky, now) {
    const c = shades(sky);
    const far = c('#a5c8ac', '#26385a'), middle = c('#6c9f78', '#1b2f45'), close = c('#3f7050', '#12222c');
    r(far, 0, 17, VIEW_W, 9);
    for (const [x, height] of [[3, 8], [8, 10], [13, 7], [18, 9], [24, 11], [29, 8], [34, 10], [38, 7]]) pine(r, x, 18, height, far);
    r(middle, 0, 20, VIEW_W, 6);
    for (const [x, height] of [[6, 10], [11, 8], [27, 9], [32, 12], [37, 9]]) pine(r, x, 21, height, middle);
    r(c('#86b56a', '#182c36'), 0, 22, VIEW_W, 4); // a clearing
    r(c('#9cc67c', '#1e3540'), 11, 23, 15, 1);
    for (const [x, height] of [[1, 15], [5, 11], [35, 13], [39, 17]]) pine(r, x, 24, height, close);
    if (sky.dark < 0.5) { // a deer that looks up now and then
      const up = Math.sin(now / 3000) > -0.2;
      r('#a9744a', 19, 20, 4, 2);
      r('#a9744a', 19, 22, 1, 2);
      r('#a9744a', 22, 22, 1, 2);
      r('#a9744a', 23, up ? 18 : 21, 1, 2);
      r('#a9744a', 23, up ? 18 : 22, 2, 1);
      if (up) r('#6b4530', 23, 16, 1, 2);
    } else for (let i = 0; i < 6; i++) { // fireflies
      if (Math.sin(now / 800 + i * 2.1) > 0) r('#e6f58a', 10 + i * 4 + Math.round(Math.sin(now / 2300 + i) * 2), 19 + (i * 5) % 5, 1, 1);
    }
  },

  medieval(r, sky, now) {
    const c = shades(sky);
    peak(r, 5, 13, 1.6, c('#a8bccb', '#28335a'), c('#97adbf', '#222c50'));
    peak(r, 37, 12, 1.4, c('#a8bccb', '#28335a'), c('#97adbf', '#222c50'));
    r(c('#8fbb74', '#1e3340'), 0, 20, VIEW_W, 6);
    r(c('#8fbb74', '#1e3340'), 8, 18, 26, 2);
    // A castle on a hill, with flags in the wind.
    const stone = c('#b9b3ab', '#3a3f60'), shade = c('#98928c', '#2c3050'), roof = c('#a8433f', '#3a2444');
    r(stone, 12, 13, 19, 6);
    for (let x = 12; x < 31; x += 2) r(stone, x, 12, 1, 1);
    [[9, 8, 5], [24, 5, 5], [31, 9, 4]].forEach(([x, y, w], i) => {
      r(stone, x, y, w, 19 - y);
      r(shade, x + w - 1, y, 1, 19 - y);
      for (let k = 0; k < 3; k++) r(roof, x - 1 + k, y - 1 - k, w + 2 - k * 2, 1);
      r(isLit(sky, now, i) ? LIT : c('#5b5560', '#1a1c34'), x + 1, y + 3, 1, 2);
      const mast = x + Math.floor(w / 2);
      r(shade, mast, y - 6, 1, 3);
      r(c('#e0ae48', '#6a5a58'), mast + 1, y - 6, Math.sin(now / 500 + i) > 0 ? 3 : 2, 1);
    });
    r(c('#5a3d2a', '#1c1628'), 16, 15, 3, 4);
    r(c('#d8c49a', '#2f3650'), 16, 19, 4, 2);
    r(c('#d8c49a', '#2f3650'), 14, 21, 4, 2);
    r(c('#d8c49a', '#2f3650'), 11, 23, 5, 3);
    r(c('#5d9150', '#15262f'), 31, 22, 5, 3);
    r(c('#5d9150', '#15262f'), 3, 22, 4, 3);
  },

  // Out of a spaceship, where it is always night.
  space(r, _, now) {
    for (let y = 0; y < VIEW_H; y++) r(mix('#0b0d24', '#2a1b4d', y / (VIEW_H - 1)), 0, y, VIEW_W, 1);
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(i * 17.3 + now / (900 + i % 3 * 700)) % VIEW_W, y = i * 11 % VIEW_H;
      r(`rgba(255,255,255,${(0.35 + 0.3 * (i % 3) * (0.7 + 0.3 * Math.sin(now / 700 + i))).toFixed(2)})`, x, y, 1, 1);
    }
    // A planet with a ring, and its moon that goes around it.
    const angle = now / 9000, mx = Math.round(27 + Math.cos(angle) * 14), my = Math.round(11 + Math.sin(angle) * 5), behind = Math.sin(angle) < 0;
    const moon = () => { r('#d8d3e6', mx, my, 2, 2); r('#a49fbd', mx + 1, my + 1, 1, 1); };
    if (behind) moon();
    for (let y = -6; y < 6; y++) {
      const half = Math.round(6 * Math.sqrt(1 - ((y + 0.5) / 6) ** 2));
      r(['#ffb27a', '#f08f6a', '#ffc592'][Math.floor((y + 6) / 2) % 3], 28 - half, 11 + y, half * 2, 1);
      r('rgba(60,20,70,.35)', 28 + Math.floor(half / 3), 11 + y, half - Math.floor(half / 3), 1);
    }
    r('#cbb8ff', 18, 13, 5, 1);
    r('#cbb8ff', 20, 12, 3, 1);
    r('#cbb8ff', 22, 13, 13, 1);
    r('#8f7fd0', 21, 14, 14, 1);
    r('#cbb8ff', 33, 12, 5, 1);
    if (!behind) moon();
    // The ground of a small blue world below.
    for (let y = 0; y < 5; y++) r(['#8fe0ff', '#4fa8e0', '#3f8fd0', '#3f8fd0', '#357dbd'][y], 0, 21 + y, 5 + y * 4, 1);
    r('#7fd08a', 2, 23, 5, 1);
    r('#7fd08a', 6, 24, 6, 1);
    const flight = now % 26_000 / 5000; // a rocket passes
    if (flight < 1) {
      const x = Math.round(flight * 48) - 6, y = Math.round(19 - flight * 14);
      r('#ff9a56', x - 2, y, 2, 1);
      r('#eef2fa', x, y, 4, 1);
      r('#ef6a5b', x + 4, y, 1, 1);
    }
  },
} satisfies Record<string, Scenery>;

export type ViewId = keyof typeof VIEW_PAINT;
