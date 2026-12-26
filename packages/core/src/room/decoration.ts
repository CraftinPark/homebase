import type { CostumeId } from './costumes';
import type { ClockId } from './clocks';
import type { MatId } from './mats';
import type { ViewId } from './scenery';
import type { Rect } from './sprites';

// Paints an area of the given size from (0, 0). Both sizes are whole tiles.
type Paint = (r: Rect, w: number, h: number) => void;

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
} satisfies Record<string, Paint>;

export type WallId = keyof typeof WALL_PAINT;
export type FloorId = keyof typeof FLOOR_PAINT;
export interface RoomStyle { wall: WallId; floor: FloorId; outside: ViewId; clock: ClockId; mat: MatId; costume: CostumeId } // and what the hero wears in it
