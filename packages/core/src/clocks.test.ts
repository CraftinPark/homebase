import { describe, expect, it } from 'vitest';
import { CLOCKS, CLOCK_X, clockTime, lightingAt, skyAt, type ClockId } from './index';

const at = (hour: number, minute = 5) => new Date(2026, 11, 25, hour, minute);
const ids = Object.keys(CLOCKS) as ClockId[];

describe('clocks', () => {
  it('tells the time in AM and PM', () => {
    expect([0, 9, 12, 13, 23].map(h => Object.values(clockTime(at(h))).join('|')))
      .toEqual(['12|05|AM', ' 9|05|AM', '12|05|PM', ' 1|05|PM', '11|05|PM']);
  });
  it('stays inside its own size at any time', () => {
    for (const id of ids) for (let hour = 0; hour < 24; hour++) for (let minute = 0; minute < 60; minute += 5) for (const now of [0, 500, 1300]) {
      const { w, h, paint } = CLOCKS[id];
      paint((color, x, y, pw, ph) => {
        if (![x, y, pw, ph].every(Number.isInteger) || x < 0 || y < 0 || pw < 1 || ph < 1 || x + pw > w || y + ph > h) {
          throw new Error(`${id} ${hour}:${minute}: ${color} ${x},${y} ${pw}x${ph}`);
        }
      }, at(hour, minute), now);
    }
  });
  it('shines only when the clock has a light', () => {
    const colors = (id: ClockId) => lightingAt(skyAt(at(22)), { x: 0, y: 0 }, 0, true, false, undefined, id).glows.filter(g => g.x === CLOCK_X).map(g => g.color);
    expect(colors('neon')).toContain('255,110,200');
    expect(colors('digital')).toContain('111,242,208');
    expect(colors('cuckoo').length).toBe(colors('neon').length - 1);
  });
});
