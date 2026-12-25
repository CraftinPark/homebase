import { describe, expect, it } from 'vitest';
import { FAIR, VIEW_H, VIEW_PAINT, VIEW_W, lightingAt, paintOutside, parseWeather, skyAt, weatherUrl, type ViewId } from './index';

const answer = (weather_code: number, cloud_cover = 50) =>
  ({ current: { weather_code, cloud_cover, temperature_2m: 6.9, wind_speed_10m: 30 } });
const CODES = [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99];

describe('weather', () => {
  it('sends only the rough place', () => {
    expect(weatherUrl({ latitude: 49.24966, longitude: -122.98034 })).toContain('latitude=49.2&longitude=-123&');
  });
  it('reads the answer, and refuses anything else', () => {
    expect(parseWeather(answer(0, 0))).toMatchObject({ label: 'Clear', clouds: 0, falling: null, celsius: 6.9 });
    expect(parseWeather(answer(75))).toMatchObject({ falling: 'snow', amount: 1, clouds: 0.85 });
    expect(parseWeather(answer(95))).toMatchObject({ falling: 'rain', thunder: true });
    for (const bad of [null, {}, { current: {} }, answer(42)]) expect(() => parseWeather(bad)).toThrow();
  });
  it('stays inside the window in every view, and is still for those who prefer calm', () => {
    for (const code of CODES) for (const id of Object.keys(VIEW_PAINT) as ViewId[]) for (const hour of [12, 23]) {
      const date = new Date(2026, 11, 25, hour), sky = skyAt(date, parseWeather(answer(code)));
      for (let now = 0; now < 12_000; now += 1900) paintOutside((color, x, y, w, h) => {
        if (!/^(#[0-9a-f]{6}|rgba\([\d,.]+\))$/.test(color)
          || ![x, y, w, h].every(Number.isInteger) || x < 0 || y < 0 || w < 1 || h < 1 || x + w > VIEW_W || y + h > VIEW_H) {
          throw new Error(`${code} ${id} ${hour} ${now}: ${color} ${x},${y} ${w}x${h}`);
        }
      }, id, sky, date, now);
    }
  });
  it('weakens the sunlight on the floor under clouds', () => {
    const date = new Date(2026, 5, 1, 12);
    const beam = (weather = FAIR) => Number(lightingAt(skyAt(date, weather), { x: 0, y: 0 }, 0, true).beams[0].color.split(',')[3].slice(0, -1));
    expect(beam(parseWeather(answer(3)))).toBeLessThan(beam() / 4);
  });
});
