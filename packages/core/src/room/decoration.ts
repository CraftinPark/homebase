import type { CostumeId } from './costumes';
import type { ClockId } from './clocks';
import type { MatId } from './mats';
import type { ViewId } from './scenery';
import type { Rect } from './sprites';
import type { SuiteId } from './suites';

// Paints an area of the given size from (0, 0). Both sizes are whole tiles.
type Paint = (r: Rect, w: number, h: number) => void;

// Leaves out what is outside of the area.
const within = (paint: Paint): Paint => (r, w, h) => paint((color, x, y, pw, ph) => {
  const left = Math.max(0, x), top = Math.max(0, y), right = Math.min(w, x + pw), bottom = Math.min(h, y + ph);
  if (right > left && bottom > top) r(color, left, top, right - left, bottom - top);
}, w, h);

function skirting(r: Rect, w: number, h: number, color: string) {
  r(color, 0, h - 3, w, 3);
}

const stripes = (base: string, stripe: string, wood: string): Paint => (r, w, h) => {
  r(base, 0, 0, w, h);
  for (let x = 4; x < w; x += 16) r(stripe, x, 0, 8, h);
  skirting(r, w, h, wood);
};

const planks = (base: string, line: string): Paint => (r, w, h) => {
  r(base, 0, 0, w, h);
  for (let y = 0, row = 1; y < h; y += 16, row++) {
    r(line, 0, y + 7, w, 1);
    r(line, 0, y + 15, w, 1);
    for (let x = row % 2 * 16; x < w; x += 32) {
      r(line, x + 3, y, 1, 7);
      r(line, x + 13, y + 8, 1, 7);
    }
  }
};

export const WALL_PAINT = {
  lavender: stripes('#8f7fb0', '#9a8bbb', '#5b3622'),
  sage: stripes('#8fa888', '#9bb394', '#5b3622'),
  panels(r, w, h) {
    r('#d9c7a8', 0, 0, w, h);
    const top = h - 20;
    r('#b98f6a', 0, top, w, 20);
    r('#d0a880', 0, top, w, 2);
    for (let x = 0; x < w; x += 16) {
      r('#9c7352', x + 2, top + 5, 12, 10);
      r('#b98f6a', x + 3, top + 6, 11, 9);
    }
    skirting(r, w, h, '#7a4a2b');
  },
  brick(r, w, h) {
    r('#7c4a42', 0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 6, row++) {
      for (let x = row % 2 ? -8 : 0; x < w; x += 16) {
        const left = Math.max(0, x), right = Math.min(w, x + 15);
        r((x + row * 48) % 80 === 0 ? '#b06a58' : '#a05c4e', left, y, right - left, 5);
      }
    }
    skirting(r, w, h, '#4a2b1b');
  },
  stars(r, w, h) {
    r('#2f3560', 0, 0, w, h);
    for (let x = 0; x < w; x += 16) for (let y = 0; y < h; y += 16) {
      const odd = (x + y) / 16 % 2;
      if (odd) r('#8f97cc', x + 11, y + 11, 1, 1);
      else {
        r('#f2d58a', x + 4, y + 6, 3, 1);
        r('#f2d58a', x + 5, y + 5, 1, 3);
      }
    }
    skirting(r, w, h, '#1f2342');
  },
  // Trunks in the mist, below a roof of leaves.
  forest: within((r, w, h) => {
    r('#86a583', 0, 0, w, h);
    for (let x = 0; x < w; x += 48) {
      for (const [dx, wide] of [[3, 4], [19, 3], [33, 4]]) r('#789875', x + dx, 0, wide, h);
      for (const [dx, wide] of [[11, 6], [41, 5]]) {
        r('#66865f', x + dx, 0, wide, h);
        r('#739369', x + dx + 1, 0, 1, h);
        r('#66865f', x + dx + wide, 17, 3, 1);
      }
    }
    for (let x = 0, i = 0; x < w; x += 6, i++) {
      const low = [6, 9, 7, 10, 5, 8, 10, 7][i % 8];
      r('#5a7d50', x, 0, 6, low);
      r('#5a7d50', x + 1, low, 4, 1);
      r('#6b9059', x + 1, low - 4, 3, 1);
    }
    for (let x = 0, i = 0; x < w; x += 4, i++) r('#54764a', x + 1, h - 5 - i * 5 % 3, 2, 5); // ferns
    skirting(r, w, h, '#46663e');
  }),
  // The wall of a castle.
  medieval: within((r, w, h) => {
    r('#6f6a66', 0, 0, w, h);
    for (let y = 3, row = 0; y < h; y += 8, row++) for (let x = row % 2 ? -9 : 0, i = 0; x < w; x += 18, i++) {
      const tone = (i * 7 + row * 5) % 6;
      r(['#8f8982', '#8f8982', '#98928a', '#8f8982', '#86807a', '#8f8982'][tone], x, y, 17, 7);
      r(tone === 2 ? '#a59f96' : '#9a948c', x, y, 17, 1);
    }
    r('#4a3020', 0, 0, w, 4); // a beam
    r('#6b452c', 0, 0, w, 3);
    skirting(r, w, h, '#4a3020');
  }),
  // The inside of a spaceship.
  space: within((r, w, h) => {
    r('#474f78', 0, 0, w, h);
    for (let x = 0, i = 0; x < w; x += 24, i++) {
      r('#363d62', x, 0, 1, h);
      r('#555e8a', x + 1, 0, 1, h);
      r('#363d62', x, 28, 24, 1);
      r('#555e8a', x, 29, 24, 1);
      r('#30365a', x + 4, 34, 16, 5); // a vent, or a row of lights
      if (i % 3) for (const y of [35, 37]) r('#3f466c', x + 5, y, 14, 1);
      else [0, 4, 8, 12].forEach((dx, k) => r(['#5fe6ff', '#a184ff', '#5fe6ff', '#ff9a56'][k], x + 5 + dx, 36, 2, 1));
    }
    r('#dde4f1', 0, 0, w, 2);
    r('#5fe6ff', 0, 2, w, 1);
    skirting(r, w, h, '#2b3154');
    r('#4fbfd8', 0, h - 3, w, 1);
  }),
} satisfies Record<string, Paint>;

export const FLOOR_PAINT = {
  oak: planks('#c08a5a', '#a87446'),
  walnut: planks('#7d5540', '#674433'),
  carpet(r, w, h) {
    r('#7f9a86', 0, 0, w, h);
    for (let y = 0; y < h; y += 4) for (let x = y % 8 ? 2 : 0; x < w; x += 4) r('#8ca793', x, y + 1, 1, 1);
  },
  tatami(r, w, h) {
    r('#b9b47c', 0, 0, w, h);
    for (let y = 1; y < h; y += 2) r('#aea971', 0, y, w, 1);
    for (let y = 0, row = 0; y < h; y += 32, row++) {
      r('#4f6148', 0, y, w, 1);
      for (let x = row % 2 * 32; x < w; x += 64) r('#4f6148', x, y, 1, Math.min(32, h - y));
    }
  },
  tiles(r, w, h) {
    for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) {
      const light = (x + y) / 16 % 2 === 0;
      r(light ? '#d8d0c4' : '#8d8a9c', x, y, 16, 16);
      r(light ? '#c4bbae' : '#7b788b', x, y + 15, 16, 1);
      r(light ? '#c4bbae' : '#7b788b', x + 15, y, 1, 16);
    }
  },
  // Moss, with leaves and small flowers here and there.
  forest: within((r, w, h) => {
    r('#83a05c', 0, 0, w, h);
    for (let y = 0, row = 0; y < h; y += 8, row++) for (let x = row % 2 * 8, i = 0; x < w; x += 16, i++) {
      const kind = (i * 5 + row * 3) % 11;
      if (kind % 3 === 0) {
        r('#789553', x, y + 2, 12, 5);
        r('#789553', x + 3, y + 1, 6, 7);
      }
      r('#93b16a', x + 3, y + 3, 1, 2);
      r('#93b16a', x + 5, y + 2, 1, 3);
      if (kind === 4) {
        r('#fff5dc', x + 9, y + 3, 3, 1);
        r('#fff5dc', x + 10, y + 2, 1, 3);
        r('#ffcf5c', x + 10, y + 3, 1, 1);
      }
      if (kind === 7) {
        r('#b98a4a', x + 9, y + 4, 3, 1);
        r('#b98a4a', x + 10, y + 3, 2, 1);
      }
    }
  }),
  // Flagstones.
  medieval: within((r, w, h) => {
    r('#746b60', 0, 0, w, h);
    const stones = [[0, 0, 22, 15], [23, 0, 24, 11], [0, 16, 14, 15], [15, 16, 31, 7], [23, 12, 24, 3], [15, 24, 16, 7], [32, 24, 15, 7]];
    for (let y = 0; y < h; y += 32) for (let x = -24 * (y / 32 % 2), i = 0; x < w; x += 48, i++) stones.forEach(([dx, dy, sw, sh], k) => {
      const tone = (k * 3 + i * 2 + y / 32) % 5;
      r(['#a1968a', '#a1968a', '#ab9f92', '#978c80', '#a1968a'][tone], x + dx, y + dy, sw, sh);
      r('#b3a89b', x + dx, y + dy, sw, 1);
    });
  }),
  // Metal plates.
  space: within((r, w, h) => {
    for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) {
      const other = (x + y) / 32 % 2;
      r(other ? '#969fb8' : '#8f98b2', x, y, 32, 32);
      r('#a7b0c7', x, y, 32, 1);
      r('#a7b0c7', x, y, 1, 32);
      r('#717a95', x, y + 31, 32, 1);
      r('#717a95', x + 31, y, 1, 32);
      for (const [dx, dy] of [[3, 3], [27, 3], [3, 27], [27, 27]]) r('#7c859f', x + dx, y + dy, 1, 1);
      if (other) for (const dy of [12, 15, 18]) r('#868fa9', x + 9, y + dy, 14, 1);
    }
  }),
} satisfies Record<string, Paint>;

export type WallId = keyof typeof WALL_PAINT;
export type FloorId = keyof typeof FLOOR_PAINT;
export interface RoomStyle {
  wall: WallId; floor: FloorId; outside: ViewId; clock: ClockId; mat: MatId;
  bed: SuiteId; books: SuiteId; board: SuiteId; desk: SuiteId; fridge: SuiteId; music: SuiteId; // the lamps match the bed or the desk
  costume: CostumeId; // what the hero wears in it
}
