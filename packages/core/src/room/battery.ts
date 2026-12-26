import type { Glow } from './light';
import type { Rect } from './sprites';

// The battery on the wall over the bookshelf, straight up from the bed. It has a cell for each hour of sleep.
export const BATTERY = { x: 8, y: 2, w: 31, h: 12 };
const CELLS = 6, CELL_W = 3, CELL_H = 6;

export interface RoomRest { bedtime: number; level: number } // how far going to bed is, in ms (bedtime.ts), and how full it is now
const charging = (bedtime: number) => Math.min(1, bedtime / 3000);

const colorOf = (level: number) => (level < 1 / 6 ? '#e2574f' : level < 0.5 ? '#ffc94d' : '#6fe08a');
const LIGHT: Record<string, string> = { '#e2574f': '226,87,79', '#ffc94d': '255,201,77', '#6fe08a': '111,224,138' };

export function paintBattery(r: Rect, { bedtime, level }: RoomRest, now: number) {
  const { x, y, w, h } = BATTERY, color = colorOf(level);
  r('#2b2833', x, y, w - 2, h);
  r('#6b6878', x + 1, y + 1, w - 4, h - 2);
  r('#9390a3', x + 1, y + 1, w - 4, 1);
  r('#15131b', x + 2, y + 2, w - 6, h - 4);
  r('#2b2833', x + w - 2, y + 3, 2, h - 6);
  r('#9390a3', x + w - 2, y + 4, 1, h - 8);
  const filled = level * CELLS;
  for (let i = 0; i < CELLS; i++) {
    const left = x + 3 + i * (CELL_W + 1), top = y + 3, part = Math.min(1, Math.max(0, filled - i));
    r('#26232e', left, top, CELL_W, CELL_H);
    // The cell that is filling rises from the bottom.
    const high = Math.round(part * CELL_H);
    if (high) {
      r(color, left, top + CELL_H - high, CELL_W, high);
      r('rgba(255,255,255,.45)', left, top + CELL_H - high, CELL_W, 1);
    }
    if (bedtime && part < 1 && filled >= i) r(`rgba(${LIGHT[color]},${(charging(bedtime) * (0.3 + 0.3 * Math.sin(now / 500))).toFixed(2)})`, left, top, CELL_W, CELL_H);
  }
}

// Its light on the wall, which breathes while it charges.
export function batteryGlow({ bedtime, level }: RoomRest, now: number): Glow {
  const { x, y, w, h } = BATTERY;
  return {
    x: x + w / 2, y: y + h / 2, radius: 34, color: LIGHT[colorOf(level)],
    alpha: 0.12 + 0.2 * level + charging(bedtime) * (0.16 + 0.08 * Math.sin(now / 900)),
  };
}
