import { guessPlace, moonAt, sunAt, type Body } from '../astronomy';
import type { LightName } from '../pages';
import { clockGlow, type ClockId } from './clocks';
import { SUITES, type SuiteId } from './suites';
import { FAIR, coverOf, type Weather } from '../weather';

const parse = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export function mix(a: string, b: string, t: number): string {
  const p = parse(a), q = parse(b);
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

export const fade = (color: string, alpha: number) => `rgba(${parse(color).join()},${alpha.toFixed(3)})`;

// By how high the sun is, in degrees: sky top, sky bottom, light in the room, how dark it is (0 to 1: how far the lamps are on)
type Shade = [number, string, string, string, number];
const NIGHT: Shade = [-14, '#0b1030', '#1c2350', '#4c5190', 1];
const NOON: Shade = [20, '#6dbcf0', '#bfe6fa', '#ffffff', 0];
const MORNING: Shade[] = [NIGHT, [-7, '#2a2f66', '#6a5080', '#6f6a9c', 0.95], [0, '#5a5a9a', '#f0a080', '#b39cba', 0.55], [8, '#7fc4ee', '#cfeaf5', '#fff4e4', 0], NOON];
const EVENING: Shade[] = [NIGHT, [-7, '#1c2050', '#4a3a70', '#6a6298', 0.97], [0, '#6a4f9a', '#f58a58', '#d49c98', 0.6], [8, '#7ab8e8', '#f5dcb0', '#fff0d8', 0], NOON];

function blend(a: Shade, b: Shade, t: number): Shade {
  return [a[0] + (b[0] - a[0]) * t, mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t), a[4] + (b[4] - a[4]) * t];
}

function shadeAt(shades: Shade[], altitude: number): Shade {
  const i = shades.findIndex(s => s[0] > altitude);
  if (i === 0) return shades[0];
  if (i < 0) return shades[shades.length - 1];
  const a = shades[i - 1], b = shades[i];
  return blend(a, b, (altitude - a[0]) / (b[0] - a[0]));
}

export interface Sky {
  top: string; bottom: string; room: string; dark: number; weather: Weather;
  sun: Body; moon: Body & { phase: number };
  south: boolean; // south of the equator, where the sun moves from right to left
}

// The sky over a place. Without one, the place is guessed from the time zone.
export function skyAt(date: Date, weather = FAIR, place = guessPlace(date)): Sky {
  const sun = sunAt(date, place);
  // Morning turns into evening around noon, and back around midnight, softly where the sun is low then.
  const evening = Math.min(1, Math.max(0, 0.5 + 1.5 * Math.sin(sun.turn)));
  const [, top, bottom, room, dark] = blend(shadeAt(MORNING, sun.altitude), shadeAt(EVENING, sun.altitude), evening);
  // Clouds make the sky grey, and more so when it rains or snows.
  const grey = coverOf(weather) * (weather.falling === 'rain' ? 0.9 : 0.75);
  return {
    top: mix(top, mix('#8793a6', '#12162a', dark), grey),
    bottom: mix(bottom, mix('#bcc4ce', '#262b42', dark), grey),
    room, dark, weather, sun, moon: moonAt(date, place), south: place.latitude < 0,
  };
}

// How bright the moon shines in, from 0 to 1: not when it is down, new or behind clouds, or by day.
export function moonlight({ dark, moon, weather }: Sky) {
  const full = (1 - Math.cos(moon.phase * Math.PI * 2)) / 2;
  return Math.max(0, dark - 0.5) * 2 * full * Math.min(1, Math.max(0, moon.altitude / 10)) * (1 - 0.85 * coverOf(weather));
}

// How bright each light is, from 0 (off) to 1.
export type Lights = Record<LightName, number>;

// How much what glows stands out, from 0 to 1: not with the room light on, and with it off a little even by day.
const gloomAt = ({ dark }: Sky, roomLight: boolean) => (roomLight ? 0 : Math.max(dark, 0.5));

// Until someone chooses, the room light is on by day, and the lamps are on in the evening instead.
export function lightsAt(sky: Sky, chosen: Partial<Record<LightName, boolean>> = {}): Lights {
  const evening = sky.dark > 0.2;
  const on = { ceiling: !evening, lamp: evening, desklamp: evening, bedlamp: evening, ...chosen };
  const glow = Math.max(0.3, gloomAt(sky, on.ceiling)); // lamps hardly show in a bright room
  return {
    ceiling: on.ceiling ? 1 : 0, lamp: on.lamp ? glow : 0, desklamp: on.desklamp ? glow : 0,
    bedlamp: on.bedlamp ? glow : 0,
  };
}

// A lamp's glow follows its light. `always` lamps shine a little in the daytime too.
interface Lamp { name?: LightName; x: number; y: number; radius: number; color: string; light: number; glow: number; always?: number }
export const LAMPS: Lamp[] = [
  { name: 'lamp', x: 232, y: 95, radius: 92, color: '255,190,110', light: 0.8, glow: 0.3 }, // floor lamp
  { name: 'bedlamp', x: 10, y: 85, radius: 52, color: '255,195,120', light: 0.7, glow: 0.3 },
  { name: 'desklamp', x: 184, y: 35, radius: 46, color: '255,205,130', light: 0.6, glow: 0.3 }, // desk lamp
];

// The middle of the clock on the wall.
export const CLOCK_X = 166, CLOCK_Y = 12;

const MUSIC_LAMP: Lamp = { x: 228, y: 154, radius: 40, color: '255,150,200', light: 0.6, glow: 0.24, always: 0.35 };

export const WINDOW_X = 98; // the window's left edge
export const WINDOW_Y = 8;
// Its four panes. The light in the room doesn't change what is outside.
export const PANES = [2, 23].flatMap(x => [2, 16].map(y => ({ x: WINDOW_X + x, y: WINDOW_Y + y, w: 19, h: 12, color: '#ffffff' })));

export interface Glow { x: number; y: number; radius: number; color: string; alpha: number } // color as 'r,g,b'
export interface Box { x: number; y: number; w: number; h: number; color: string }

// How far a glow has faded, as [distance from its center, part of its alpha].
export const GLOW_STOPS: [number, number][] = [[0, 1], [0.4, 0.42], [1, 0]];

// The light over the painted world, for an app to draw in this order:
// 1. on a separate layer, fill with `ambient`, add `pools` and fill `panes`; multiply the world by that layer
// 2. where the light through the window falls, as in sun.ts, divide by 1 - `sun`: the canvas calls that color-dodge
// 3. add `glows` and `dust`
export interface Lighting {
  ambient: string;
  pools: Glow[];
  panes: Box[];
  sun: SunColors;
  glows: Glow[];
  dust: Box[];
}

export interface SunColors { floor: string; body: string; edge: string }
type Parts = [number, number, number];
const tone = (parts: Parts, strength: number) => `rgb(${parts.map(p => Math.round(255 * p * strength)).join()})`;

const sunColors = (floor: Parts, body: Parts, edge: Parts, strength: number): SunColors => ({ floor: tone(floor, strength), body: tone(body, strength), edge: tone(edge, strength) });

// `music` is the power of the record player.
export function lightingAt(
  sky: Sky, hero: { x: number; y: number }, now: number, calm: boolean, music = 0, lights = lightsAt(sky), clock: ClockId = 'digital', suites: { bed?: SuiteId; desk?: SuiteId; music?: SuiteId } = {},
): Lighting {
  const time = calm ? 0 : now;
  const sun = 1 - 0.85 * coverOf(sky.weather);
  const gloom = gloomAt(sky, lights.ceiling > 0);
  const clockColor = clockGlow(clock);
  const lamps = [
    ...LAMPS.map(lamp => ({ ...lamp, color: SUITES[suites[lamp.name === 'desklamp' ? 'desk' : 'bed'] ?? 'classic'].light ?? lamp.color })),
    ...(clockColor ? [{ x: CLOCK_X, y: CLOCK_Y, radius: 24, color: clockColor, light: 0.4, glow: 0.3, always: 0.4 }] : []),
    ...(music ? [{ ...MUSIC_LAMP, color: SUITES[suites.music ?? 'classic'].light ?? MUSIC_LAMP.color, light: MUSIC_LAMP.light * music, glow: MUSIC_LAMP.glow * music }] : []),
  ];
  const lamp = lamps.map((p, i) => (p.name ? lights[p.name] : Math.max(gloom, p.always ?? 0)) * (1 + 0.03 * Math.sin(time / 700 + i * 2)));
  return {
    ambient: lights.ceiling ? mix(sky.room, '#fff6ea', Math.min(1, sky.dark * 2)) : mix(sky.room, '#8a8a98', 0.5 * (1 - sky.dark)),
    pools: [
      ...lamps.map((p, i) => ({ ...p, alpha: p.light * lamp[i] })),
      // A soft light goes with the hero, so that they stand out at night.
      { x: hero.x, y: hero.y - 11, radius: 42, color: '255,220,185', alpha: lights.ceiling ? 0 : 0.7 * sky.dark },
      // Daylight from the window, which matters when the room light is off.
      { x: WINDOW_X + 22, y: 62, radius: 130, color: '255,248,232', alpha: 0.4 * (1 - sky.dark) * (0.6 + 0.4 * sun) },
    ],
    panes: PANES,
    // Painted things get brighter by this part of their own color, so that what is black stays black.
    // It is stronger on who stands upright in it, and most on the edges that face the window.
    sun: sky.sun.altitude <= 0
      ? sunColors([0.16, 0.21, 0.34], [0.26, 0.32, 0.46], [0.45, 0.55, 0.72], moonlight(sky))
      : sunColors([0.15, 0.15, 0.1], [0.36, 0.33, 0.22], [0.72, 0.68, 0.52], (1 - sky.dark) * sun * Math.min(1, sky.sun.altitude / 4)), // it fades before it sets
    glows: lamps.map((p, i) => ({ ...p, radius: p.radius * 0.5, alpha: p.glow * lamp[i] })),
    dust: calm ? [] : Array.from({ length: 12 }, (_, i) => ({
      x: Math.round(WINDOW_X - 22 + (i * 37 + now / (260 + i * 23)) % 90),
      y: Math.round(50 + (i * 29 + now / (420 + i * 31)) % 80),
      w: 1, h: 1,
      color: `rgba(255,236,190,${(0.22 + 0.18 * Math.sin(now / 1100 + i)) * sun})`,
    })),
  };
}
