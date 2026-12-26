import { describe, expect, it } from 'vitest';
import { NO_REST, batteryGlow, emptyData, fullAt, getUp, goToSleep, levelAt, paintBattery, upgrade } from './index';

const HOUR = 3_600_000, NIGHT = Date.UTC(2026, 11, 26, 23);

describe('sleep', () => {
  it('fills the battery in 6 hours, and drains it by day', () => {
    let d = goToSleep(emptyData(), NIGHT);
    expect([0, 3, 6, 12].map(h => levelAt(d.rest, NIGHT + h * HOUR))).toEqual([0, 0.5, 1, 1]);
    expect(fullAt(d.rest)).toBe(NIGHT + 6 * HOUR);
    d = getUp(d, NIGHT + 7 * HOUR);
    expect([7, 15, 23, 40].map(h => levelAt(d.rest, NIGHT + h * HOUR))).toEqual([1, 0.5, 0, 0]);
  });
  it('goes on from where it was after getting up for a moment', () => {
    let d = getUp(goToSleep(emptyData(), NIGHT), NIGHT + 3 * HOUR);
    d = goToSleep(d, NIGHT + 3 * HOUR);
    expect(levelAt(d.rest, NIGHT + 6 * HOUR)).toBeCloseTo(1);
    expect(goToSleep(d, NIGHT + 5 * HOUR)).toBe(d); // already asleep
  });
  it('is unharmed by older data, nonsense, and a clock that is behind', () => {
    const { rest: _, ...old } = emptyData();
    expect(upgrade(old).rest).toEqual(NO_REST);
    expect(upgrade({ ...old, rest: { asleep: true, at: 'x', level: 7 } as never }).rest).toEqual(NO_REST);
    expect(levelAt({ asleep: true, at: NIGHT, level: 0.5 }, NIGHT - HOUR)).toBe(0.5);
  });
  it('shows more light the fuller it is, inside its case', () => {
    const lit = (level: number) => {
      let area = 0;
      paintBattery((color, x, y, w, h) => {
        expect(x >= 0 && y >= 0 && x + w <= 48 && y + h <= 16 && w > 0 && h > 0).toBe(true);
        if (['#e2574f', '#ffc94d', '#6fe08a'].includes(color)) area += w * h;
      }, { asleep: false, level }, 0);
      return area;
    };
    const areas = [0, 0.1, 0.3, 0.5, 0.8, 1].map(lit);
    expect(areas[0]).toBe(0);
    expect(areas).toEqual([...new Set(areas)].sort((a, b) => a - b));
    expect(batteryGlow({ asleep: true, level: 1 }, 0).alpha).toBeGreaterThan(batteryGlow({ asleep: false, level: 0 }, 0).alpha);
  });
});
