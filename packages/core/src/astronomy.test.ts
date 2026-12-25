import { describe, expect, it } from 'vitest';
import { guessPlace, lightsAt, moonAt, nextSunEvent, skyAt, sunAt } from './index';

const TORONTO = { latitude: 43.7, longitude: -79.4 }, SYDNEY = { latitude: -33.9, longitude: 151.2 };
const minutesApart = (a: Date, b: string) => Math.abs(a.getTime() - Date.parse(b)) / 60_000;

describe('sun and moon', () => {
  it('knows sunset and sunrise in Toronto in winter and in summer', () => {
    const sunset = nextSunEvent(new Date('2026-12-25T18:00Z'), TORONTO)!; // 4:46 PM
    expect(sunset.kind).toBe('sunset');
    expect(minutesApart(sunset.at, '2026-12-25T21:46Z')).toBeLessThan(5);
    const sunrise = nextSunEvent(new Date('2026-12-26T03:00Z'), TORONTO)!; // 7:50 AM
    expect(sunrise.kind).toBe('sunrise');
    expect(minutesApart(sunrise.at, '2026-12-26T12:50Z')).toBeLessThan(5);
    expect(minutesApart(nextSunEvent(new Date('2026-06-21T18:00Z'), TORONTO)!.at, '2026-06-22T01:03Z')).toBeLessThan(5); // 9:03 PM
  });
  it('has no sunset in a polar summer', () => {
    expect(nextSunEvent(new Date('2026-06-21T12:00Z'), { latitude: 78, longitude: 15 })).toBeNull();
  });
  it('is dark at 6 PM in winter and light in summer, with the lamps to match', () => {
    const winter = skyAt(new Date('2026-12-25T23:00Z'), undefined, TORONTO), summer = skyAt(new Date('2026-06-21T22:00Z'), undefined, TORONTO);
    expect(winter.dark).toBeGreaterThan(0.95);
    expect(lightsAt(winter)).toMatchObject({ ceiling: 0 });
    expect(summer.dark).toBe(0);
    expect(lightsAt(summer)).toMatchObject({ ceiling: 1, lamp: 0 });
  });
  it('knows the phases of the moon', () => {
    expect(moonAt(new Date('2026-12-24T01:28Z'), TORONTO).phase).toBeCloseTo(0.5, 1);
    const fromNew = moonAt(new Date('2026-08-12T17:37Z'), TORONTO).phase; // a solar eclipse
    expect(Math.min(fromNew, 1 - fromNew)).toBeLessThan(0.03);
  });
  it('changes softly, everywhere and all year', () => {
    for (const place of [TORONTO, SYDNEY, { latitude: 1, longitude: 104 }, { latitude: 69, longitude: 19 }, { latitude: -90, longitude: 0 }]) {
      for (const day of ['2026-01-05', '2026-03-20', '2026-06-21', '2026-12-25']) {
        let before = NaN;
        for (let m = 0; m <= 1440; m += 4) {
          const sky = skyAt(new Date(Date.parse(`${day}T00:00Z`) + m * 60_000), undefined, place);
          const color = [sky.top, sky.bottom, sky.room].join('');
          expect(color).toMatch(/^(#[0-9a-f]{6}){3}$/);
          expect(sky.dark >= 0 && sky.dark <= 1).toBe(true);
          if (m) expect(Math.abs(sky.dark - before)).toBeLessThan(0.15);
          before = sky.dark;
        }
      }
    }
  });
  it('guesses a place where the sun is high at noon', () => {
    const noon = new Date(2026, 2, 20, 12);
    expect(Math.abs(sunAt(noon, guessPlace(noon)).turn)).toBeLessThan(0.6);
  });
});
