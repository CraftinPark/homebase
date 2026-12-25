import type { FridgeLight } from '../diet';
import type { LightName } from '../pages';
import { WORLD_W } from './world';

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

// How bright each light is, from 0 (off) to 1.
export type Lights = Record<LightName, number>;

// How dark the room is, from 0 to 1: with the room light on it is normally bright at any hour, and with it off it is
// darker even by day, so that what glows stands out.
const gloomAt = ({ dark }: Sky, roomLight: boolean) => (roomLight ? 0 : Math.max(dark, 0.5));

// Until someone chooses, the room light is on by day, and the lamps are on in the evening instead.
export function lightsAt(sky: Sky, chosen: Partial<Record<LightName, boolean>> = {}): Lights {
  const evening = sky.dark > 0.2;
  const on = { ceiling: !evening, string: true, lamp: evening, desklamp: evening, ...chosen };
  const glow = Math.max(0.3, gloomAt(sky, on.ceiling)); // lamps hardly show in a bright room
  return {
    ceiling: on.ceiling ? 1 : 0, string: on.string ? glow : 0, lamp: on.lamp ? glow : 0, desklamp: on.desklamp ? glow : 0,
  };
}

// A lamp's glow follows its light. `always` lamps shine a little in the daytime too.
interface Lamp { name?: LightName; x: number; y: number; radius: number; color: string; light: number; glow: number; always?: number }
const LAMPS: Lamp[] = [
  { name: 'lamp', x: 232, y: 95, radius: 92, color: '255,190,110', light: 0.8, glow: 0.3 }, // floor lamp
  { name: 'desklamp', x: 168, y: 35, radius: 46, color: '255,205,130', light: 0.6, glow: 0.3 }, // desk lamp
  { x: 150, y: 32, radius: 34, color: '110,200,255', light: 0.5, glow: 0.26, always: 0.3 }, // screen
  { x: 160, y: 11, radius: 22, color: '111,242,208', light: 0.4, glow: 0.3, always: 0.4 }, // clock
];

// The small light on the fridge's door.
const FRIDGE_LIGHT = { x: 211, y: 34 };
const FRIDGE_COLORS = { green: '125,255,138', orange: '255,150,70' };

const MUSIC_LAMP: Lamp = { x: 224, y: 148, radius: 40, color: '255,150,200', light: 0.6, glow: 0.24, always: 0.35 };

// The string of lights along the wall.
const BULBS = Array.from({ length: WORLD_W / 16 }, (_, i) => ({
  x: 8 + i * 16, y: 3 + (i % 2) * 2, color: ['255,196,110', '255,150,120', '255,226,150'][i % 3],
}));

export const WINDOW_X = 98; // the window's left edge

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

export function lightingAt(
  sky: Sky, hero: { x: number; y: number }, now: number, calm: boolean, music = false, lights = lightsAt(sky),
  fridge: FridgeLight = 'off',
): Lighting {
  const time = calm ? 0 : now;
  const gloom = gloomAt(sky, lights.ceiling > 0);
  const lamps = music ? [...LAMPS, MUSIC_LAMP] : [...LAMPS];
  if (fridge !== 'off') lamps.push({ ...FRIDGE_LIGHT, radius: 16, color: FRIDGE_COLORS[fridge], light: 0.4, glow: 0.5, always: 0.6 });
  const lamp = lamps.map((p, i) => (p.name ? lights[p.name] : Math.max(gloom, p.always ?? 0)) * (1 + 0.03 * Math.sin(time / 700 + i * 2)));
  return {
    ambient: lights.ceiling ? mix(sky.room, '#fff6ea', Math.min(1, sky.dark * 2)) : mix(sky.room, '#4c5190', gloom - sky.dark),
    pools: [
      ...lamps.map((p, i) => ({ ...p, alpha: p.light * lamp[i] })),
      // A soft light goes with the hero, so that they stand out at night.
      { x: hero.x + 8, y: hero.y + 2, radius: 42, color: '255,220,185', alpha: 0.7 * gloom },
      ...BULBS.map(b => ({ ...b, radius: 20, alpha: 0.35 * lights.string })),
    ],
    solids: [
      { x: 0, y: 2, w: WORLD_W, h: 1, color: 'rgba(29,24,48,.6)' },
      ...BULBS.map(b => ({ x: b.x, y: b.y, w: 2, h: 2, color: lights.string > 0 ? `rgb(${b.color})` : '#5f5674' })),
      ...(fridge === 'off' ? [] : [{ x: FRIDGE_LIGHT.x - 1, y: FRIDGE_LIGHT.y - 1, w: 2, h: 2, color: `rgb(${FRIDGE_COLORS[fridge]})` }]),
    ],
    // Sun or moonlight falling through the window onto the floor.
    beams: [WINDOW_X + 2, WINDOW_X + 23].map(x => ({
      color: sky.dark > 0.5 ? 'rgba(120,150,255,.09)' : `rgba(255,226,150,${0.17 * (1 - sky.dark)})`,
      points: [[x, 50], [x + 19, 50], [x + 1, 128], [x - 26, 128]] as [number, number][],
    })),
    glows: [
      ...lamps.map((p, i) => ({ ...p, radius: p.radius * 0.5, alpha: p.glow * lamp[i] })),
      ...BULBS.map((b, i) => ({
        x: b.x + 1, y: b.y + 1, radius: 9, color: b.color,
        alpha: 0.5 * lights.string * (0.75 + 0.25 * Math.sin(time / 900 + i * 1.9)),
      })),
    ],
    dust: calm ? [] : Array.from({ length: 12 }, (_, i) => ({
      x: Math.round(WINDOW_X - 22 + (i * 37 + now / (260 + i * 23)) % 90),
      y: Math.round(50 + (i * 29 + now / (420 + i * 31)) % 80),
      w: 1, h: 1,
      color: `rgba(255,236,190,${0.22 + 0.18 * Math.sin(now / 1100 + i)})`,
    })),
  };
}
