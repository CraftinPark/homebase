const parse = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export function mix(a: string, b: string, t: number): string {
  const p = parse(a), q = parse(b);
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// hour, sky top, sky bottom, light in the room, how dark it is (0 to 1: how far the lamps are on)
const DAY: [number, string, string, string, number][] = [
  [0, '#0b1030', '#1c2350', '#4c5190', 1],
  [5, '#0b1030', '#1c2350', '#4c5190', 1],
  [6.5, '#5a5a9a', '#f0a080', '#b39cba', 0.6],
  [8, '#7fc4ee', '#cfeaf5', '#fff4e4', 0],
  [12, '#6dbcf0', '#bfe6fa', '#ffffff', 0],
  [16.5, '#7ab8e8', '#f5dcb0', '#fff0d8', 0],
  [18.5, '#6a4f9a', '#f58a58', '#d49c98', 0.7],
  [20, '#1c2050', '#4a3a70', '#6a6298', 1],
  [21.5, '#0b1030', '#1c2350', '#4c5190', 1],
  [24, '#0b1030', '#1c2350', '#4c5190', 1],
];

export interface Sky { top: string; bottom: string; room: string; dark: number }

export function skyAt(date: Date): Sky {
  const hour = date.getHours() + date.getMinutes() / 60;
  const i = DAY.findIndex(k => k[0] > hour);
  const a = DAY[i - 1], b = DAY[i];
  const t = (hour - a[0]) / (b[0] - a[0]);
  return { top: mix(a[1], b[1], t), bottom: mix(a[2], b[2], t), room: mix(a[3], b[3], t), dark: a[4] + (b[4] - a[4]) * t };
}

// A lamp's glow follows its light. `always` lamps shine a little in the daytime too, and `fire` flickers.
interface Lamp {
  x: number; y: number; radius: number; color: string; // color as 'r,g,b'
  light: number; glow: number; always?: number; fire?: boolean;
}
const LAMPS: Lamp[] = [
  // library: fireplace and reading lamp
  { x: 120, y: 54, radius: 100, color: '255,140,60', light: 0.95, glow: 0.4, always: 0.45, fire: true },
  { x: 72, y: 104, radius: 58, color: '255,200,120', light: 0.75, glow: 0.32 },
  // home: floor lamp, desk lamp, screen and clock
  { x: 344, y: 31, radius: 92, color: '255,190,110', light: 0.8, glow: 0.3 },
  { x: 312, y: 35, radius: 46, color: '255,205,130', light: 0.6, glow: 0.3 },
  { x: 294, y: 32, radius: 34, color: '110,200,255', light: 0.5, glow: 0.26, always: 0.3 },
  { x: 296, y: 13, radius: 22, color: '111,242,208', light: 0.4, glow: 0.3, always: 0.4 },
  // gym: two ceiling lights and the treadmill's screen
  { x: 488, y: 4, radius: 96, color: '190,215,255', light: 0.75, glow: 0.22 },
  { x: 594, y: 4, radius: 96, color: '190,215,255', light: 0.75, glow: 0.22 },
  { x: 544, y: 34, radius: 26, color: '110,230,240', light: 0.4, glow: 0.25, always: 0.3 },
  // the wall chart
  { x: 496, y: 22, radius: 40, color: '120,185,255', light: 0.55, glow: 0.2, always: 0.2 },
  // light in the doorways, to show the way
  { x: 200, y: 108, radius: 34, color: '255,205,140', light: 0.5, glow: 0.1 },
  { x: 440, y: 108, radius: 34, color: '255,205,140', light: 0.5, glow: 0.1 },
];
const TUBES = [476, 582].map(x => ({ x, y: 1, w: 24, h: 2, color: '#eaf3ff' }));

// The string of lights at home.
const HOME_X = 208, HOME_W = 224;
const BULBS = Array.from({ length: 14 }, (_, i) => ({
  x: HOME_X + 8 + i * 16, y: 3 + (i % 2) * 2, color: ['255,196,110', '255,150,120', '255,226,150'][i % 3],
}));

const WINDOWS = [226, 572]; // left edges, as painted in scene.ts

export interface Glow { x: number; y: number; radius: number; color: string; alpha: number } // color as 'r,g,b'
export interface Box { x: number; y: number; w: number; h: number; color: string }
export interface Beam { color: string; points: [number, number][] }

// How far a glow has faded, as [distance from its center, part of its alpha].
export const GLOW_STOPS: [number, number][] = [[0, 1], [0.4, 0.42], [1, 0]];

// The light over the painted world, for an app to draw in this order:
// 1. on a separate layer, fill with `ambient` and add `pools`; multiply the world by that layer
// 2. paint `solids` normally
// 3. add `beams`, `glows` and `dust`
export interface Lighting {
  ambient: string;
  pools: Glow[];
  solids: Box[];
  beams: Beam[];
  glows: Glow[];
  dust: Box[];
}

export function lightingAt(sky: Sky, hero: { x: number; y: number }, now: number, calm: boolean): Lighting {
  const time = calm ? 0 : now;
  const flicker = (fire: boolean | undefined, i: number) => (fire
    ? 1 + 0.07 * Math.sin(time / 140) + 0.05 * Math.sin(time / 57)
    : 1 + 0.03 * Math.sin(time / 700 + i * 2));
  const lamp = LAMPS.map((p, i) => Math.max(sky.dark, p.always ?? 0) * flicker(p.fire, i));
  return {
    ambient: sky.room,
    pools: [
      ...LAMPS.map((p, i) => ({ ...p, alpha: p.light * lamp[i] })),
      // A soft light goes with the hero, so that they stand out at night.
      { x: hero.x + 8, y: hero.y + 2, radius: 48, color: '255,220,185', alpha: 0.7 * sky.dark },
      ...BULBS.map(b => ({ ...b, radius: 20, alpha: 0.35 * sky.dark })),
    ],
    solids: [
      { x: HOME_X, y: 2, w: HOME_W, h: 1, color: 'rgba(29,24,48,.6)' },
      ...BULBS.map(b => ({ x: b.x, y: b.y, w: 2, h: 2, color: `rgb(${b.color})` })),
      ...TUBES,
    ],
    // Sun or moonlight falling through the windows onto the floor.
    beams: WINDOWS.flatMap(left => [left + 2, left + 23].map(x => ({
      color: sky.dark > 0.5 ? 'rgba(120,150,255,.09)' : `rgba(255,226,150,${0.17 * (1 - sky.dark)})`,
      points: [[x, 50], [x + 19, 50], [x + 1, 128], [x - 26, 128]] as [number, number][],
    }))),
    glows: [
      ...LAMPS.map((p, i) => ({ ...p, radius: p.radius * 0.5, alpha: p.glow * lamp[i] })),
      ...BULBS.map((b, i) => ({
        x: b.x + 1, y: b.y + 1, radius: 9, color: b.color,
        alpha: 0.5 * Math.max(0.15, sky.dark) * (0.75 + 0.25 * Math.sin(time / 900 + i * 1.9)),
      })),
    ],
    dust: calm ? [] : WINDOWS.flatMap(left => Array.from({ length: 10 }, (_, i) => ({
      x: Math.round(left - 22 + (i * 37 + now / (260 + i * 23)) % 90),
      y: Math.round(50 + (i * 29 + now / (420 + i * 31)) % 80),
      w: 1, h: 1,
      color: `rgba(255,236,190,${0.22 + 0.18 * Math.sin(now / 1100 + i)})`,
    }))),
  };
}
