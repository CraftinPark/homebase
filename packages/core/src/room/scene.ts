import type { Page } from '../pages';
import type { Sky } from './light';
import { HERO_ABOVE_TILE, SHELF_BOOKS, decor, furniture, paintHero, type Painter } from './sprites';
import type { HeroView } from './walker';
import { DOOR_COLS, DOOR_ROWS, ROOMS, ROWS, THINGS, TILE, WALL_ROWS, WORLD_H, WORLD_W } from './world';

export type { Painter } from './sprites';

export interface Scene {
  hero: HeroView;
  sky: Sky;
  date: Date;
  booksRead: number;
  now: number; // milliseconds, for animation
  calm: boolean; // the user prefers less motion
}

export const OUTSIDE = '#0d0b14';
const WALL_TOP = '#2a2436';
const WALL = WALL_ROWS * TILE;

interface Look { wall: string; stripe: string; skirting: string; floor: string; gap: string; planks: boolean }
const LOOKS: Record<Page, Look> = {
  books: { wall: '#3f5f55', stripe: '#466a5f', skirting: '#4a2d1e', floor: '#96623f', gap: '#7c4e31', planks: true },
  home: { wall: '#8f7fb0', stripe: '#9a8bbb', skirting: '#5b3622', floor: '#c08a5a', gap: '#a87446', planks: true },
  health: { wall: '#8a9bb0', stripe: '#93a5ba', skirting: '#3a4252', floor: '#5b6270', gap: '#515866', planks: false },
};

function paintFloor({ rect }: Painter, look: Look, col: number, w: number, fromRow: number, toRow: number) {
  for (let r = fromRow; r < toRow; r++) {
    const x = col * TILE, y = r * TILE;
    rect(look.floor, x, y, w * TILE, TILE);
    if (look.planks) {
      rect(look.gap, x, y + 7, w * TILE, 1);
      rect(look.gap, x, y + 15, w * TILE, 1);
      for (let c = col; c < col + w; c++) if ((c + r) % 2 === 0) {
        rect(look.gap, c * TILE + 3, y, 1, 7);
        rect(look.gap, c * TILE + 13, y + 8, 1, 7);
      }
    } else {
      rect(look.gap, x, y + 15, w * TILE, 1);
      for (let c = col; c < col + w; c++) rect(look.gap, c * TILE + 15, y, 1, TILE);
    }
  }
}

function paintBuilding(p: Painter) {
  const { rect } = p;
  rect(WALL_TOP, -6, -6, WORLD_W + 12, WORLD_H + 12);
  for (const { page, col, w } of ROOMS) {
    const look = LOOKS[page], x = col * TILE;
    rect(look.wall, x, 0, w * TILE, WALL);
    for (let sx = 4; sx < w * TILE; sx += 16) rect(look.stripe, x + sx, 0, 8, WALL);
    rect(look.skirting, x, WALL - 3, w * TILE, 3);
    paintFloor(p, look, col, w, WALL_ROWS, ROWS);
  }
  for (const col of DOOR_COLS) {
    const x = col * TILE, top = DOOR_ROWS[0] * TILE;
    paintFloor(p, LOOKS.home, col, 1, DOOR_ROWS[0], DOOR_ROWS[0] + DOOR_ROWS.length);
    rect('#6d5f8c', x, top - TILE, TILE, TILE);
    rect('#5b3622', x, top - 3, TILE, 3);
  }
}

// Paints the whole world without its light, which is in light.ts.
export function paintWorld(p: Painter, { hero, sky, date, booksRead, now, calm }: Scene) {
  const { rect } = p;
  paintBuilding(p);
  decor.rug(rect, 1 * TILE, 6 * TILE, '#7a3b46', '#d9a55a', 80);
  decor.window(rect, 226, 8, sky);
  decor.clock(rect, 284, 8, date);
  decor.picture(rect, 354, 10);
  decor.rug(rect, 17 * TILE, 6 * TILE, '#c4604c', '#e8b04a', 96);
  decor.mirror(rect, 452, 6);
  decor.window(rect, 572, 8, sky);
  decor.mat(rect, 32 * TILE, 8 * TILE);

  // Farther things first, so that nearer ones cover them.
  let shelved = 0;
  const items = THINGS.map(o => {
    const books = Math.max(0, booksRead - shelved);
    if (o.name === 'shelf') shelved += SHELF_BOOKS;
    return {
      base: (o.row + o.h) * TILE,
      paint: () => furniture[o.name](rect, o.col * TILE, o.row * TILE, { books, now: calm ? 0 : now }),
    };
  });
  items.push({
    base: hero.y + TILE,
    paint: () => {
      rect('rgba(20,16,30,.35)', hero.x + 3, hero.y + 12, 10, 3);
      paintHero(p, { ...hero, y: hero.y - HERO_ABOVE_TILE, now, calm });
    },
  });
  items.sort((a, b) => a.base - b.base).forEach(i => i.paint());
}
