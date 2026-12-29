import { WINDOW_X, WINDOW_Y, PANES, type SunColors } from './light';
import type { Painter, Rect, Sprite } from './sprites';
import { WALL_H } from './world';

// Sun or moonlight that comes through the window. Everything here has a place in the room: x, its depth (where it stands on
// the floor, as y) and its height over the floor. Seen from the front, that is at (x, depth - height). The light goes the
// same way everywhere: with each pixel that it sinks, it comes FORWARD pixels into the room, and drifts to the left. What is
// in its way, such as the bars of the window, the hero or a cat, takes it from all that is behind.
// No furniture stands where it falls. If that changes, it has to be added here, or the light goes through it.
const FORWARD = 2, LEFT = 22 / 78; // LEFT is for each pixel into the room
const driftAt = (depth: number) => (depth - WALL_H) * LEFT;

// The glass, as heights over the floor.
const GLASS = PANES.map(({ x, y, w, h }) => ({ left: x, right: x + w, low: WALL_H - y - h, high: WALL_H - y }));
const LOW = Math.min(...GLASS.map(g => g.low)), HIGH = Math.max(...GLASS.map(g => g.high));
const END = WALL_H + HIGH * FORWARD;
// All that the light can reach, also on someone who stands in it.
export const SUNNY = { x: Math.floor(WINDOW_X - driftAt(END)), y: WINDOW_Y, w: Math.ceil(44 + driftAt(END)), h: END - WINDOW_Y };
export const SUN_FROM = WALL_H + LOW * FORWARD; // where it begins on the floor

// Someone in the light: a flat picture that stands at this depth.
interface Body { image: Sprite; x: number; y: number; from: number; to: number; depth: number }
export interface Standee { depth: number; paint(p: Painter): void }
function bodiesOf({ depth, paint }: Standee): Body[] {
  const bodies: Body[] = [];
  paint({ rect: () => {}, sprite: (image, x, y, from, to) => { bodies.push({ image, x, y, from, to, depth }); } });
  return bodies;
}
const heightOf = ({ depth, y }: Body, row: number) => depth - y - row; // of the row's lower edge
const isSolid = ({ image, from, to }: Body, column: number, row: number) => row >= from && row < to && (image[row][column] ?? '.') !== '.';

// Runs of pixels in a row that `test` accepts.
function runs(width: number, test: (column: number) => boolean, use: (start: number, length: number) => void) {
  for (let i = 0; i < width; i++) {
    const start = i;
    while (i < width && test(i)) i++;
    if (i > start) use(start, i - start);
  }
}

// The light of a pixel of `body` came through the glass, and nobody nearer to the window is in the way.
function isLit(body: Body, column: number, row: number, others: Body[]) {
  const x = body.x + column + 0.5, height = heightOf(body, row) + 0.5, { depth } = body;
  const x0 = x + driftAt(depth), height0 = height + (depth - WALL_H) / FORWARD; // where it came through the wall
  if (!GLASS.some(g => x0 > g.left && x0 < g.right && height0 > g.low && height0 < g.high)) return false;
  return !others.some(o => {
    const away = depth - o.depth;
    return away > 0 && isSolid(o, Math.floor(x + away * LEFT - o.x), Math.floor(o.depth - height - away / FORWARD - o.y + 1));
  });
}

// Fills everything that the light falls on with its color by `light`, and takes it away with `dark`, whose colors don't matter. All
// shadows are taken from the same light, so they become one where they meet.
export function paintSun(light: Rect, dark: Painter, colors: SunColors, standees: Standee[]) {
  for (const { left, right, low, high } of GLASS) {
    for (let y = WALL_H + low * FORWARD; y < WALL_H + high * FORWARD; y++) light(colors.floor, Math.round(left - driftAt(y + 0.5)), y, right - left, 1);
  }
  const all = standees.map(standee => ({ standee, bodies: bodiesOf(standee) })).sort((a, b) => a.standee.depth - b.standee.depth);
  const bodies = all.flatMap(a => a.bodies);
  // On the floor. In whole pixels from the body, so that a shadow moves as smoothly as who casts it.
  for (const body of bodies) for (let row = body.from; row < body.to; row++) {
    const height = heightOf(body, row);
    if (height < 0) continue;
    const drift = Math.round((height + 0.5) * FORWARD * LEFT);
    runs(body.image[row].length, i => isSolid(body, i, row), (start, length) =>
      dark.rect('#000', body.x + start - drift, body.depth + height * FORWARD, length, FORWARD));
  }
  // Then on everyone, the nearest to us last, who also hide what is behind them.
  for (const { standee, bodies: own } of all) {
    standee.paint(dark);
    if (standee.depth <= WALL_H) continue; // on the window sill, where the light is on the other side
    for (const body of own) for (let row = body.from; row < body.to; row++) {
      const lit = [...body.image[row]].map((_, i) => isSolid(body, i, row) && isLit(body, i, row, bodies));
      const isEdge = (i: number) => !isSolid(body, i, row - 1) || !isSolid(body, i + 1, row); // it comes from above and the right
      for (const edge of [false, true]) {
        runs(lit.length, i => lit[i] && isEdge(i) === edge, (start, length) => light(edge ? colors.edge : colors.body, body.x + start, body.y + row, length, 1));
      }
    }
  }
}
