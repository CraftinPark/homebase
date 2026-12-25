import { coverOf } from '../weather';
import { fade, mix, type Sky } from './light';
import { VIEW_H, VIEW_W } from './scenery';
import type { Rect } from './sprites';

// Weather over any view from the window. Everything follows from `now`, so that nothing moves when it stands still.

// Under clouds the land loses its color; in snow it turns white, and the most on top of things.
export function veilLand(r: Rect, tops: number[], { dark, weather }: Sky) {
  const cover = coverOf(weather), snow = weather.falling === 'snow';
  if (cover === 0) return;
  const veil = snow ? fade(mix('#eef3fa', '#56608c', dark), 0.4) : fade(mix('#8691a4', '#10142a', dark), 0.3 * cover);
  tops.forEach((top, x) => {
    if (top >= VIEW_H) return;
    r(veil, x, top, 1, VIEW_H - top);
    if (snow) r(mix('#ffffff', '#8b97c8', dark), x, top, 1, 1);
  });
}

const FLASHES = [[4000, 110], [4260, 160]]; // when a flash starts and how long it takes, in milliseconds
const BOLT = [[0, 0], [-1, 2], [-2, 4], [0, 5], [-1, 7], [-2, 9], [-3, 11]];

export function paintLightning(r: Rect, now: number) {
  const round = 11_000, t = now % round;
  if (!FLASHES.some(([start, length]) => t >= start && t < start + length)) return;
  r('rgba(214,222,255,.28)', 0, 0, VIEW_W, VIEW_H);
  const x = 6 + Math.floor(now / round) * 13 % 30;
  for (const [dx, y] of BOLT) r('#fff6c8', x + dx, y, 1, 2);
}

export function paintFalling(r: Rect, { dark, weather: { falling, amount, wind } }: Sky, now: number) {
  const snow = falling === 'snow';
  const count = Math.round((snow ? 14 : 12) + amount * (snow ? 40 : 44));
  const slant = Math.min(1, wind / 40) * (snow ? 14 : 10); // how far the wind carries it on its way down
  const color = snow ? mix('#ffffff', '#c3cbec', dark) : fade(mix('#e2effc', '#9fb4e4', dark), 0.65);
  for (let i = 0; i < count; i++) {
    const seconds = snow ? 5 + i % 5 * 0.8 : 0.55 + i % 4 * 0.08;
    const way = (now / 1000 / seconds + i * 0.618) % 1;
    const sway = snow ? Math.sin(now / 900 + i) * 1.2 : 0;
    const x = ((i * 17 + way * slant + sway) % VIEW_W + VIEW_W) % VIEW_W;
    r(color, Math.floor(x), Math.floor(way * (VIEW_H + 2)) - 2, 1, snow ? 1 : 2);
  }
}

export function paintFog(r: Rect, { dark }: Sky, now: number) {
  const color = mix('#dfe4e8', '#4a5273', dark);
  for (let y = 0; y < VIEW_H; y++) r(fade(color, 0.3 + 0.45 * y / VIEW_H), 0, y, VIEW_W, 1);
  // Thicker banks drift by.
  [[10, 22, 90], [15, 28, 60], [20, 24, 120]].forEach(([y, w, seconds], i) => {
    const x = Math.round((now / 1000 / seconds + i * 0.37) % 1 * (VIEW_W + w)) - w;
    r(fade(color, 0.35), x, y, w, 2);
    r(fade(color, 0.35), x + 4, y + 2, w - 7, 1);
  });
}
