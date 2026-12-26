import { describe, expect, it } from 'vitest';
import { BEDSIDE, BEDTIME_MS, SPACE, bedLights, bedPlace, blendLighting, lightingAt, lightsAt, paintGettingIn, paintInBed, skyAt, NO_REST, batteryGlow, emptyData, fullAt, getUp, goToSleep, levelAt, paintBattery, upgrade } from './index';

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
      }, { bedtime: 0, level }, 0);
      return area;
    };
    const areas = [0, 0.1, 0.3, 0.5, 0.8, 1].map(lit);
    expect(areas[0]).toBe(0);
    expect(areas).toEqual([...new Set(areas)].sort((a, b) => a - b));
    expect(batteryGlow({ bedtime: BEDTIME_MS, level: 1 }, 0).alpha).toBeGreaterThan(batteryGlow({ bedtime: 0, level: 0 }, 0).alpha);
  });
  it('goes to bed without a jump, in every bed', () => {
    expect(SPACE.isFree(BEDSIDE, { wide: 6, deep: 2 })).toBe(true);
    for (let t = 0; t < BEDTIME_MS; t += 16) {
      const a = bedPlace(t), b = bedPlace(t + 16);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(1);
    }
    const { look, room } = emptyData();
    for (const suite of ['classic', 'forest', 'medieval', 'space'] as const) for (let t = 0; t <= BEDTIME_MS; t += 100) {
      let drawn = 0;
      const painter = {
        rect: (color: string, x: number, y: number, w: number, h: number) => { if (color.includes('NaN') || !(w > 0 && h > 0 && x >= 0 && x + w <= 48 && y >= 70 && y + h <= 134)) throw new Error(`${suite} ${t}: ${color} ${x},${y} ${w}x${h}`); },
        sprite: (rows: readonly string[]) => { drawn += rows.join('').replaceAll('.', '').length; },
      };
      const bed = { t, look, costume: room.costume, suite, now: t, calm: false };
      paintInBed(painter, bed);
      if (t < 1050) paintGettingIn(painter, bed);
      expect(drawn).toBeGreaterThan(150);
    }
  });
  it('turns the lights off one after the other, without a jump', () => {
    for (const hour of [12, 23]) {
      const sky = skyAt(new Date(2026, 11, 26, hour)), chosen = { ceiling: true, lamp: true, desklamp: true, bedlamp: true };
      expect(bedLights(sky, chosen, 0).lights).toEqual(lightsAt(sky, chosen));
      expect(Object.values(bedLights(sky, chosen, BEDTIME_MS).lights)).toEqual([0, 0, 0, 0]);
      let before: number | null = null;
      for (let t = 0; t <= BEDTIME_MS; t += 16) {
        const { from, to, amount } = bedLights(sky, chosen, t), light = (l: typeof from) => lightingAt(sky, BEDSIDE, 0, true, 0, l);
        const { ambient } = blendLighting(light(from), light(to), amount);
        const bright = [1, 3, 5].reduce((sum, i) => sum + parseInt(ambient.slice(i, i + 2), 16), 0) / 765;
        if (before !== null) expect(Math.abs(bright - before)).toBeLessThan(0.04);
        before = bright;
      }
    }
  });
});
