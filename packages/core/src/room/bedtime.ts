import type { LightName } from '../pages';
import type { CostumeId } from './costumes';
import { paintHero, restingSprite, RESTING_SIZE } from './hero';
import { lightsAt, mix, type Lighting, type Lights, type Sky } from './light';
import type { Look } from './look';
import type { Point } from './space';
import type { Painter, Rect } from './sprites';
import { SUITES, type SuiteId } from './suites';
import { thingNamed } from './world';

// Going to bed, as a timeline in ms: it runs forward to fall asleep, and backward to get up.
export const BEDTIME_MS = 6800;
export const BEDSIDE: Point = { x: 26, y: 130 }; // where it starts and ends
const HOP = 600, SIT = 1050, SHOES_OFF = 1500, LIE = 1900, LAIN = 2550, COVER = 2700, COVERED = 3500, EYES_SHUT = 5400, DREAM = 6000;
const LIGHTS_FROM = 1400, LIGHTS_TO = 5200;
const ORDER: LightName[] = ['ceiling', 'desklamp', 'lamp', 'bedlamp'];

const part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const smooth = (t: number) => t * t * (3 - 2 * t);
const between = (a: number, b: number, t: number) => a + (b - a) * t;

// The lights that are on go out one after the other, the one beside the bed last. The light in the room is `amount` of the
// way from that of `from` to that of `to`.
export function bedLights(sky: Sky, chosen: Partial<Record<LightName, boolean>>, t: number) {
  const start = lightsAt(sky, chosen), names = ORDER.filter(name => start[name] > 0);
  const gone = part(t, LIGHTS_FROM, LIGHTS_TO) * names.length, whole = Math.floor(gone), amount = smooth(gone - whole);
  const after = (count: number) => lightsAt(sky, Object.fromEntries(ORDER.map(name => [name, names.slice(count).includes(name)])));
  const from = after(whole), to = after(Math.min(names.length, whole + 1));
  const lights = Object.fromEntries(ORDER.map(name => [name, between(from[name], to[name], amount)])) as Lights;
  return { from, to, amount, lights };
}

// Both must be for the same room and moment.
export function blendLighting(a: Lighting, b: Lighting, amount: number): Lighting {
  if (amount <= 0) return a;
  const blend = (from: Lighting['pools'], to: Lighting['pools']) => from.map((p, i) => ({ ...p, alpha: between(p.alpha, to[i].alpha, amount) }));
  return { ...a, ambient: mix(a.ambient, b.ambient, amount), pools: blend(a.pools, b.pools), glows: blend(a.glows, b.glows) };
}

// Where the hero is, for the light around them and the view: from beside the bed to the pillow.
export function bedPlace(t: number): Point {
  const up = smooth(part(t, HOP, SIT)), down = smooth(part(t, LIE, LAIN));
  return { x: between(BEDSIDE.x, 12, down), y: between(between(BEDSIDE.y, 122, up), 115, down) };
}

// The bed's own pixels, so that every design can have its blanket turned down.
const beds = new Map<SuiteId, Map<string, string>>();
function pixelsOf(suite: SuiteId) {
  let pixels = beds.get(suite);
  if (!pixels) {
    beds.set(suite, pixels = new Map());
    SUITES[suite].bed((color, x, y, w, h) => {
      if (!color.startsWith('rgba')) for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) pixels!.set(`${i},${j}`, color);
    }, 0, 0, { on: false, now: 0 });
  }
  return pixels;
}
const FOLD = 19, FOLD_W = 4, BLANKET_END = 44, TOP = -1, BOTTOM = 23, SHEET = 17; // columns and rows of all beds
const OPEN = 32; // how far the blanket is turned down

// Copies columns of the bed: `source` says from where.
function copyBed(r: Rect, suite: SuiteId, x: number, y: number, from: number, to: number, source: (column: number) => number) {
  const pixels = pixelsOf(suite);
  for (let row = TOP; row < BOTTOM; row++) for (let i = from; i < to;) {
    const color = pixels.get(`${source(i)},${row}`), start = i;
    while (i < to && pixels.get(`${source(i)},${row}`) === color) i++;
    if (color) r(color, x + start, y + row, i - start, 1);
  }
}

export interface Bedtime { t: number; look: Look; costume: CostumeId; suite: SuiteId; now: number; calm: boolean }
export const isOnBed = (t: number) => t >= SIT;

// With less motion the hero is either up or in bed.
const poseTime = ({ t, calm }: Bedtime) => (calm ? (t > BEDTIME_MS / 2 ? BEDTIME_MS : 0) : t);

// The hero before they sit on the bed: a yawn, and a hop.
export function paintGettingIn(p: Painter, bed: Bedtime) {
  const t = poseTime(bed), hop = part(t, HOP, SIT), { x, y } = bedPlace(t);
  const yawns = t > 150 && t < HOP - 50;
  paintHero(p, { ...bed, dir: 'down', x, y: Math.round(y - Math.sin(hop * Math.PI) * 6), frame: 0, now: yawns ? 0 : 500, calm: !yawns && bed.calm });
}

// The bed and who is in it. Paint it over the bed.
export function paintInBed(p: Painter, bed: Bedtime) {
  const t = poseTime(bed), { look, suite, now, calm } = bed, { x, y } = thingNamed('bed'), { rect } = p;
  const edge = Math.round(t < LIE ? between(FOLD, OPEN, smooth(part(t, 100, HOP))) : between(OPEN, FOLD, smooth(part(t, COVER, COVERED))));
  copyBed(rect, suite, x, y, FOLD, edge, () => SHEET);
  if (t >= SHOES_OFF) for (const left of [20, 25]) { // neatly beside the bed
    rect('rgba(38,20,48,.3)', left, 131, 4, 1);
    rect('#f4f1ea', left, 129, 3, 2);
    rect('#b5b1ad', left, 130, 3, 1);
  }
  if (isOnBed(t)) {
    const down = smooth(part(t, LIE, LAIN)), shut = t >= EYES_SHUT || (t > SIT + 250 && t < SIT + 420);
    const sprite = restingSprite(look, t < SHOES_OFF ? bed.costume : 'sweater', Math.round(down * 6) * 15, shut, t >= SHOES_OFF);
    p.sprite(sprite, x + Math.round(between(9, -2, down)), y + Math.round(between(-1, -9, down)), 0, RESTING_SIZE);
  }
  copyBed(rect, suite, x, y, edge, BLANKET_END, i => (i - edge < FOLD_W ? FOLD + i - edge : i));
  const covered = part(t, COVERED - 300, COVERED);
  if (!covered) return;
  // The blanket over the body rises and sinks with each breath.
  const breath = !calm && now % 4200 > 2100 ? 1 : 0;
  rect(`rgba(255,255,255,${0.14 * covered})`, x + 21, y + 4 - breath, 17, 8 + breath);
  rect(`rgba(255,255,255,${0.12 * covered})`, x + 22, y + 4 - breath, 14, 2);
  rect(`rgba(20,14,40,${0.22 * covered})`, x + 21, y + 12, 18, 1);
  const dreams = part(t, DREAM, BEDTIME_MS);
  if (!calm && dreams) for (let i = 0; i < 2; i++) {
    const s = (now / 4200 + i / 2) % 1, color = `rgba(235,240,255,${(0.9 * dreams * Math.sin(s * Math.PI)).toFixed(2)})`;
    const left = x + 15 + Math.round(s * 8 + Math.sin(s * 7)), top = y - 5 - Math.round(s * 15);
    for (const [dx, dy, wide] of [[0, 0, 4], [2, 1, 1], [1, 2, 1], [0, 3, 4]]) rect(color, left + dx, top + dy, wide, 1);
  }
}
