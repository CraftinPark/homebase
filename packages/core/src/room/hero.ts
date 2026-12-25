import type { Painter, Sprite } from './sprites';
import type { Dir } from './world';

// The hero: medium long hair parted near the middle, dark grey sweater, black trousers, white sneakers.
// Heads are drawn by hand; the body is posed from joint angles, so that the walk flows. One letter is one pixel.
export const COLORS: Record<string, string> = {
  o: '#131118', h: '#241f27', H: '#443b46', s: '#f3cfae', S: '#d6a585', e: '#2a1c20', m: '#c5836f',
  k: '#4d5059', K: '#666a75', d: '#3a3d46', D: '#30323b', // sweater: base, light, shade, far arm
  p: '#25262f', P: '#34353f', q: '#1b1b23', w: '#efece6', v: '#aaa7a6', // trousers: near, fold, far; shoes: near, far
};

const HEADS = {
  down: [
    '..hh.hhh..', '.hhhhhhhh.', 'hhHHhhHhhh', 'hHhhhhhHhh', 'hhhhshhhhh', 'hhhsshshhh',
    'hhsssssshh', 'hhsessesh.', '.hsessesh.', '.sssmmsss.', '..ssssss..', '...SSSS...',
  ],
  up: [
    '..hh.hhh..', '.hhhhhhhh.', 'hhHhhhHhhh', 'hHhhHhhhHh', 'hhhhhhhhhh', 'hhhHhhhhhh',
    'hhhhhhHhhh', 'hhhhhhhhhh', '.hhhhhhhh.', '.hhhhhhhh.', '..hhShhh..', '...SSSS...',
  ],
  right: [
    '..hh.hhh..', '.hhhhhhhh.', 'hhhHHhhhhh', 'hhHhhhhhhh', 'hhhhhhhhsh', 'hhhhhhhshs',
    'hhhhhhhsss', 'hhhhhshses', '.hhhhssses', 'hhhhssssm.', '.hhsSssss.', '...SSSs...',
  ],
};
const TORSO = {
  down: ['..KssK..', 'kkkKKkkk', 'dkkkkkkd', 'dkkkkkkd', 'dkkkkkkd', 'dkkkkkkd', 'dkkkkkkd', 'dkkkkkkd', 'dddddddd'],
  up: ['..KKKK..', 'kkkkkkkk', 'dkkkkkkd', 'dkkkkkkd', 'dkkkkkkd', 'dkkkkkkd', 'dkkkkkkd', 'dkkkkkkd', 'dddddddd'],
  right: ['.KKK..', 'kkkkk.', 'kkkkkk', 'kkkkkk', 'kkkkkk', 'kkkkkk', 'kkkkkk', 'kkkkkk', 'dddddd'],
};

const W = 20, H = 36;
const SOLE = H - 2; // the row the shoes stand on, above the outline
const HIP = 23;
export const HERO_ABOVE_TILE = H - 16;
export const HERO_LEFT_OF_TILE = (W - 16) / 2;

interface Pose { walk: number | null; sink: number; blink: boolean } // walk: from 0 to 1, or null to stand

class Drawing {
  private cells = Array.from({ length: H }, () => Array<string>(W).fill('.'));

  dot(x: number, y: number, color: string) {
    if (color !== '.' && x >= 0 && x < W && y >= 0 && y < H) this.cells[y][x] = color;
  }
  stamp(rows: Sprite, x: number, y: number) {
    rows.forEach((row, dy) => [...row].forEach((color, dx) => this.dot(x + dx, y + dy, color)));
  }
  // A limb: a line of this width.
  limb([x0, y0]: Point, [x1, y1]: Point, width: number, color: string) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2) || 1;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / n - (width - 1) / 2), y = Math.round(y0 + (y1 - y0) * i / n);
      for (let dx = 0; dx < width; dx++) this.dot(x + dx, y, color);
    }
  }
  outlined(): Sprite {
    const filled = (x: number, y: number) => (this.cells[y]?.[x] ?? '.') !== '.';
    return this.cells.map((row, y) => row.map((color, x) => (color === '.'
      && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) ? 'o' : color)).join(''));
  }
}

type Point = [number, number];
const TURN = Math.PI * 2;
const along = ([x, y]: Point, angle: number, length: number): Point =>
  [x + Math.sin(angle) * length, y + Math.cos(angle) * length];

// A leg from the side at a moment of the walk: planted from 0 to a half, then swinging forward with a bent knee.
function sideLeg(walk: number | null) {
  const a = (walk ?? 0) * TURN;
  const thigh = walk === null ? 0 : 0.04 + 0.38 * Math.cos(a);
  const bend = walk === null ? 0 : 0.06 + 0.85 * Math.max(0, Math.sin(a - Math.PI + 0.2));
  const knee = along([0, 0], thigh, 5), ankle = along(knee, thigh - bend, 5);
  const tilt = walk === null ? 0 : (thigh - bend) * (walk < 0.4 ? 0.25 : 0.7);
  const heel: Point = [ankle[0] - 1, ankle[1] + 1];
  const toe: Point = [heel[0] + Math.cos(tilt) * 3, heel[1] - Math.sin(tilt) * 3];
  return { knee, ankle, heel, toe, low: Math.max(heel[1], toe[1]) };
}

function drawSide({ walk, sink, blink }: Pose): Sprite {
  const g = new Drawing();
  const near = sideLeg(walk), far = sideLeg(walk === null ? null : (walk + 0.5) % 1);
  // The lower foot stands on the ground, which makes the body rise and fall by itself.
  const hip: Point = [9.5, SOLE - 1 - Math.max(near.low, far.low)];
  const at = ([x, y]: Point): Point => [hip[0] + x, hip[1] + y];
  const top = Math.round(hip[1]) - 9 + sink;
  const swing = walk === null ? 0 : Math.cos(walk * TURN);

  const arm = (forward: number, sleeve: string, hand: string) => {
    const shoulder: Point = [9.5, top + 2], upper = forward * 0.42;
    const elbow = along(shoulder, upper, 4), wrist = along(elbow, upper + 0.12 + 0.3 * Math.max(0, forward), 3.5);
    g.limb(shoulder, elbow, 2, sleeve);
    g.limb(elbow, wrist, 2, sleeve);
    g.stamp([hand + hand], Math.round(wrist[0] - 0.5), Math.round(wrist[1]) + 1);
  };
  const leg = (l: typeof near, cloth: string, shoe: string) => {
    g.limb(at([0, 0]), at(l.knee), 4, cloth);
    g.limb(at(l.knee), at(l.ankle), 3, cloth);
    g.limb(at(l.heel), at(l.toe), 1, shoe);
    g.limb(at([l.heel[0], l.heel[1] + 1]), at([l.toe[0], l.toe[1] + 1]), 1, shoe);
  };
  arm(swing, 'D', 'S');
  leg(far, 'q', 'v');
  leg(near, 'p', 'w');
  g.stamp(TORSO.right, 7, top);
  // A line of shade behind the near arm sets it off from the body.
  const shoulder: Point = [8.5, top + 2];
  g.limb(shoulder, along(shoulder, -swing * 0.42, 6), 2, 'd');
  arm(-swing, 'K', 's');
  g.stamp(head('right', blink), 5, top - 11);
  return g.outlined();
}

function drawFront(dir: 'down' | 'up', { walk, sink, blink }: Pose): Sprite {
  const g = new Drawing();
  const swing = walk === null ? 0 : Math.cos(walk * TURN); // 1 when the left leg is in front
  // The body is highest as one leg passes the other.
  const rise = walk !== null && Math.abs(swing) < 0.6 ? 1 : 0;
  const top = HIP - 9 - rise + sink;
  const toViewer = dir === 'down' ? 1 : -1;

  [0, 1].forEach(side => {
    const forward = side ? -swing : swing;
    const phase = walk === null ? 0 : (walk + side / 2) % 1;
    const lift = phase > 0.5 ? Math.sin((phase - 0.5) * TURN) * 2 : 0;
    // A leg nearer to the viewer reaches lower on the screen.
    const up = walk === null ? 0 : Math.round((1 - forward * toViewer) * 0.9 + lift);
    const x = side ? 11 : 6, foot = SOLE - 1 - up;
    const cloth = forward * toViewer < -0.3 ? 'q' : 'p';
    for (let y = HIP - rise; y < foot; y++) g.stamp([cloth.repeat(3)], x, y);
    g.stamp([cloth.repeat(8)], 6, HIP - rise);
    if (lift > 1) g.stamp(['PPP'], x, HIP + 5 - rise); // the bent knee catches light
    g.stamp(dir === 'up' && lift > 1 ? ['www', 'vvv'] : ['www', 'www'], x, foot);
  });

  g.stamp(TORSO[dir], 6, top);
  [0, 1].forEach(side => {
    const forward = (side ? swing : -swing) * toViewer; // arms swing against the legs
    const length = 8 - Math.round(Math.abs(forward) * 1.4);
    const inward = forward > 0.5 ? 1 : 0;
    const x = side ? 14 : 4;
    for (let i = 0; i < length; i++) {
      const dx = i > 4 ? (side ? -inward : inward) : 0;
      g.stamp([forward < -0.5 ? 'dd' : side ? 'kd' : 'Kk'], x + dx, top + 1 + i);
    }
    g.stamp(['ss'], x + (side ? -inward : inward), top + 1 + length);
  });
  g.stamp(head(dir, blink), 5, top - 11);
  return g.outlined();
}

const head = (dir: keyof typeof HEADS, blink: boolean): Sprite =>
  (blink ? HEADS[dir].map((row, y) => row.replaceAll('e', y === 7 ? 's' : 'S')) : HEADS[dir]);
const mirror = (rows: Sprite): Sprite => rows.map(row => [...row].reverse().join(''));

const draw: Record<Dir, (pose: Pose) => Sprite> = {
  down: pose => drawFront('down', pose),
  up: pose => drawFront('up', pose),
  right: drawSide,
  left: pose => mirror(drawSide(pose)),
};

// Frame 0 stands; the frames after it are one walk of two steps.
export const WALK_FRAMES = 12;
const eachDir = <T>(make: (dir: Dir) => T) =>
  ({ up: make('up'), down: make('down'), left: make('left'), right: make('right') }) as Record<Dir, T>;
const WALK = eachDir(dir => Array.from({ length: WALK_FRAMES }, (_, i) =>
  draw[dir]({ walk: i / WALK_FRAMES, sink: 0, blink: false })));
const STAND = eachDir(dir => [0, 1].map(sink => [false, true].map(blink => draw[dir]({ walk: null, sink, blink }))));

export function heroSprite(dir: Dir, frame: number, now: number, calm: boolean): Sprite {
  if (frame > 0) return WALK[dir][frame - 1];
  const breath = !calm && now % 3200 > 1600 ? 1 : 0;
  const blink = !calm && now % 3700 < 130 ? 1 : 0;
  return STAND[dir][breath][blink];
}

// Draws the hero standing on the tile with its top left pixel at (x, y).
export function paintHero(p: Painter, { dir, x, y, frame, now, calm }: {
  dir: Dir; x: number; y: number; frame: number; now: number; calm: boolean;
}) {
  p.sprite(heroSprite(dir, frame, now, calm), x - HERO_LEFT_OF_TILE, y - HERO_ABOVE_TILE, 0, H);
}
