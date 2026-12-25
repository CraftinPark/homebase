import { WINDOW_X, type Sky } from './light';
import type { TinyBook } from '../library';
import { paintHero } from './hero';
import { decor, furniture, type Painter } from './sprites';
import type { HeroView } from './walker';
import { COLS, ROWS, THINGS, TILE, WALL_ROWS, WORLD_H, WORLD_W, type Thing } from './world';

export type { Painter } from './sprites';

export interface Scene {
  hero: HeroView;
  sky: Sky;
  date: Date;
  bookcases: TinyBook[][][]; // from roomShelves
  music: boolean; // whether the record player is on
  weeks: number[]; // average weight of each week, oldest first
  now: number; // milliseconds, for animation
  calm: boolean; // the user prefers less motion
}

export const OUTSIDE = '#0d0b14';
const WALL_TOP = '#2a2436';
const WALL = WALL_ROWS * TILE;

function paintShell({ rect }: Painter) {
  rect(WALL_TOP, -6, -6, WORLD_W + 12, WORLD_H + 12);
  rect('#8f7fb0', 0, 0, WORLD_W, WALL);
  for (let x = 4; x < WORLD_W; x += 16) rect('#9a8bbb', x, 0, 8, WALL);
  rect('#5b3622', 0, WALL - 3, WORLD_W, 3);
  for (let r = WALL_ROWS; r < ROWS; r++) {
    const y = r * TILE;
    rect('#c08a5a', 0, y, WORLD_W, TILE);
    rect('#a87446', 0, y + 7, WORLD_W, 1);
    rect('#a87446', 0, y + 15, WORLD_W, 1);
    for (let c = r % 2; c < COLS; c += 2) {
      rect('#a87446', c * TILE + 3, y, 1, 7);
      rect('#a87446', c * TILE + 13, y + 8, 1, 7);
    }
  }
}

// Paints the whole room without its light, which is in light.ts.
export function paintWorld(p: Painter, { hero, sky, date, bookcases, weeks, music, now, calm }: Scene) {
  const { rect } = p;
  paintShell(p);
  decor.window(rect, WINDOW_X, 8, sky);
  decor.clock(rect, 179, 7, date);
  decor.picture(rect, 290, 10);
  decor.rug(rect, 1 * TILE, 6 * TILE, '#7a3b46', '#d9a55a', 80);
  decor.rug(rect, 7 * TILE, 6 * TILE, '#c4604c', '#e8b04a', 96);
  decor.mat(rect, 14 * TILE, 8 * TILE);

  // Farther things first, so that nearer ones cover them.
  let cases = 0;
  const items = THINGS.map(o => {
    const books = o.name === 'shelf' ? bookcases[cases++] ?? [] : [];
    return {
      base: (o.row + o.h) * TILE,
      paint: () => furniture[o.name](rect, o.col * TILE, o.row * TILE, { books, weeks, music, now: calm ? 0 : now }),
    };
  });
  items.push({
    base: hero.y + TILE,
    paint: () => {
      rect('rgba(20,16,30,.35)', hero.x + 3, hero.y + 12, 10, 3);
      paintHero(p, { ...hero, now, calm });
    },
  });
  items.sort((a, b) => a.base - b.base).forEach(i => i.paint());
}

// Small arrows over the objects you can use. Paint them after the light, so that they also show at night.
export function paintMarkers({ rect }: Painter, things: Thing[], now: number, calm: boolean) {
  const bob = calm ? 0 : Math.round(Math.sin(now / 300));
  for (const t of things) {
    const x = (t.col + t.w / 2) * TILE - 4, y = t.row * TILE - (t.mark ?? 8) + bob;
    rect('#121117', x, y - 1, 9, 3);
    rect('#121117', x + 1, y + 2, 7, 1);
    rect('#121117', x + 2, y + 3, 5, 1);
    rect('#121117', x + 3, y + 4, 3, 1);
    for (let i = 0; i < 4; i++) rect('#ffe08a', x + 1 + i, y + i, 7 - i * 2, 1);
  }
}
