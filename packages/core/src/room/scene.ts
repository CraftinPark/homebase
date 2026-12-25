import type { Sky } from './light';
import { COLS, ROOM_W, ROWS, THINGS, TILE, WALL_ROWS } from './map';
import { SHELF_BOOKS, decor, furniture, paintHero, type Painter } from './sprites';
import type { HeroView } from './walker';

export type { Painter } from './sprites';

export interface Scene {
  hero: HeroView;
  sky: Sky;
  date: Date;
  booksRead: number;
  now: number; // milliseconds, for animation
  calm: boolean; // the user prefers less motion
}

// The left edge of a view this wide that follows the hero.
export const cameraX = (hero: HeroView, viewWidth: number) =>
  Math.round(Math.min(ROOM_W - viewWidth, Math.max(0, hero.x + 8 - viewWidth / 2)));

// Paints the whole room without its light, which is in light.ts.
export function paintRoom(p: Painter, { hero, sky, date, booksRead, now, calm }: Scene) {
  const { rect } = p;
  const wall = WALL_ROWS * TILE;
  rect('#8f7fb0', 0, 0, ROOM_W, wall);
  for (let x = 4; x < ROOM_W; x += 16) rect('#9a8bbb', x, 0, 8, wall);
  rect('#5b3622', 0, wall - 3, ROOM_W, 3);
  for (let r = WALL_ROWS; r < ROWS; r++) {
    const y = r * TILE;
    rect('#c08a5a', 0, y, ROOM_W, TILE);
    rect('#a87446', 0, y + 7, ROOM_W, 1);
    rect('#a87446', 0, y + 15, ROOM_W, 1);
    for (let c = r % 2; c < COLS + r % 2; c += 2) {
      rect('#a87446', c * TILE + 3, y, 1, 7);
      rect('#a87446', c * TILE + 13, y + 8, 1, 7);
    }
  }
  decor.window(rect, 74, 8, sky);
  decor.clock(rect, 140, 8, date);
  decor.rug(rect, 5 * TILE, 6 * TILE);

  // Farther things first, so that nearer ones cover them.
  const books = Math.min(SHELF_BOOKS, booksRead);
  const items = THINGS.map(o => ({
    base: (o.row + o.h) * TILE,
    paint: () => furniture[o.name](rect, o.col * TILE, o.row * TILE, books),
  }));
  items.push({
    base: hero.y + TILE,
    paint: () => {
      rect('rgba(43,36,64,.3)', hero.x + 3, hero.y + 13, 10, 3);
      paintHero(p, { ...hero, y: hero.y - 9, now, calm });
    },
  });
  items.sort((a, b) => a.base - b.base).forEach(i => i.paint());
}
