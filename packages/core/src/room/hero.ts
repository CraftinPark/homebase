import type { Painter, Sprite } from './sprites';
import type { Dir } from './world';

// The hero, small and cute: a big head with medium long, tousled hair on a tiny body in a dark grey sweater, black
// trousers and white sneakers. One letter is one pixel; the outline is added around the drawing.
export const COLORS: Record<string, string> = {
  o: '#131118', h: '#29232c', H: '#4a404d', s: '#f8d6b8', e: '#241a20', b: '#f0a898', m: '#c77f70',
  k: '#50535d', K: '#686c78', d: '#3c3f49', p: '#282933', q: '#1c1c24', w: '#f4f1ea', v: '#b5b1ad',
};

const HEADS = {
  down: [
    '...hh.hhhh..', '.hhhhhhhhhh.', 'hhhHHhhHhhhh', 'hhHhhhhhhHhh', 'hhhhhshhhhhh',
    'hhhsshssshhh', 'hhsesssseshh', 'hhsessssesh.', '.hbssssssbhh', '.hhssmmsshh.',
  ],
  up: [
    '...hh.hhhh..', '.hhhhhhhhhh.', 'hhhHHhhHhhhh', 'hhHhhhhhhHhh', 'hhhhhhhhhhhh',
    'hhhhHhhhhhhh', 'hhhhhhhhHhhh', 'hhhhhhhhhhh.', '.hhhhhhhhhhh', '.hh.hhhh.hh.',
  ],
  right: [
    '..hh.hhhh...', '.hhhhhhhhhh.', 'hhhhHHhhhhhh', 'hhhHhhhhhhhh', 'hhhhhhhhhshh',
    'hhhhhhhhshss', 'hhhhhhhssess', '.hhhhhhssess', 'hhhhhhssbsss', '.hhhhhsssss.',
  ],
};

const W = 16, H = 21;
const HEAD = 2, BODY = HEAD + 10, FEET = H - 2; // top rows of the head and body, and the row the shoes stand on
const HERO_ABOVE_TILE = H - 16;

interface Pose { walk: number | null; sink: number; blink: boolean } // walk: from 0 to 1, or null to stand

function drawing() {
  const cells = Array.from({ length: H }, () => Array<string>(W).fill('.'));
  const filled = (x: number, y: number) => (cells[y]?.[x] ?? '.') !== '.';
  return {
    stamp(rows: Sprite, x: number, y: number) {
      rows.forEach((row, dy) => [...row].forEach((color, dx) => { if (color !== '.') cells[y + dy][x + dx] = color; }));
    },
    outlined: (): Sprite => cells.map((row, y) => row.map((color, x) => (color === '.'
      && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) ? 'o' : color)).join('')),
  };
}

const TURN = Math.PI * 2;
// The body hops up as one leg passes the other; the head follows a moment later, which makes the walk soft.
const hop = (walk: number | null) => (walk !== null && Math.abs(Math.sin(walk * TURN)) > 0.7 ? 1 : 0);
const head = (dir: keyof typeof HEADS, blink: boolean): Sprite =>
  (blink ? HEADS[dir].map((row, y) => (y === 6 ? row.replaceAll('e', 's') : row)) : HEADS[dir]);

function draw(dir: keyof typeof HEADS, { walk, sink, blink }: Pose): Sprite {
  const g = drawing();
  const body = BODY - hop(walk) + sink;
  const swing = walk === null ? 0 : Math.cos(walk * TURN); // 1 when the first leg is in front
  const lift = (leg: number) => (walk !== null && (walk + leg / 2) % 1 > 0.55 && (walk + leg / 2) % 1 < 0.95 ? 1 : 0);

  if (dir === 'right') {
    [1, 0].forEach(leg => { // the far leg first
      const x = 6 + Math.round((leg ? -swing : swing) * 2), foot = FEET - lift(leg);
      const cloth = leg ? 'qqq' : 'ppp';
      g.stamp([cloth], 6 + Math.round((x - 6) / 2), foot - 2);
      g.stamp([cloth, leg ? 'vvv' : 'www'], x, foot - 1);
    });
    g.stamp(['ppppp'], 5, body + 4);
    g.stamp(['.kkkk.', 'kkkkkk', 'kkkkkk', 'dddddd'], 5, body);
    const arm = Math.round(-swing * 1.6);
    g.stamp(['dKK'], 6, body);
    g.stamp(['dKK'], 6 + Math.round(arm / 2), body + 1);
    g.stamp(['dss'], 6 + arm, body + 2 + (arm ? 0 : 1));
    if (!arm) g.stamp(['dKK'], 6, body + 2);
  } else {
    const toViewer = dir === 'down' ? 1 : -1;
    g.stamp(['pppppp'], 5, body + 4);
    [0, 1].forEach(leg => {
      const forward = (leg ? -swing : swing) * toViewer;
      const foot = FEET - Math.max(lift(leg), forward < -0.5 ? 1 : 0);
      const x = leg ? 9 : 5;
      for (let y = body + 5; y < foot; y++) g.stamp([forward < -0.5 ? 'qq' : 'pp'], x, y);
      g.stamp([forward < -0.5 ? 'vv' : 'ww'], x, foot);
    });
    g.stamp(['kkkkkk', 'kkkkkk', 'kkkkkk', 'dddddd'], 5, body);
    [0, 1].forEach(side => {
      const forward = (side ? swing : -swing) * toViewer; // arms swing against the legs
      const x = side ? 11 : 3, raised = Math.abs(forward) > 0.5 ? 1 : 0;
      g.stamp([side ? 'k.' : '.k', 'kk', ...(raised ? [] : ['kk']), 'ss'], x, body);
      g.stamp(['d', 'd'], side ? 10 : 5, body + 1);
    });
  }
  g.stamp(head(dir, blink), 2, HEAD - hop(walk === null ? null : (walk + 1 - 1 / WALK_FRAMES) % 1) + sink);
  return g.outlined();
}

const mirror = (rows: Sprite): Sprite => rows.map(row => [...row].reverse().join(''));
const sprite = (dir: Dir, pose: Pose) => (dir === 'left' ? mirror(draw('right', pose)) : draw(dir, pose));

// Frame 0 stands; the frames after it are one walk of two steps.
export const WALK_FRAMES = 8;
const eachDir = <T>(make: (dir: Dir) => T): Record<Dir, T> =>
  ({ up: make('up'), down: make('down'), left: make('left'), right: make('right') });
const WALK = eachDir(dir => Array.from({ length: WALK_FRAMES }, (_, i) =>
  sprite(dir, { walk: i / WALK_FRAMES, sink: 0, blink: false })));
const STAND = eachDir(dir => [0, 1].map(sink => [false, true].map(blink => sprite(dir, { walk: null, sink, blink }))));

export function heroSprite(dir: Dir, frame: number, now: number, calm: boolean): Sprite {
  if (frame > 0) return WALK[dir][frame - 1];
  const breath = !calm && now % 2400 > 1200 ? 1 : 0;
  const blink = !calm && now % 3700 < 130 ? 1 : 0;
  return STAND[dir][breath][blink];
}

// Draws the hero standing on the tile with its top left pixel at (x, y).
export function paintHero(p: Painter, { dir, x, y, frame, now, calm }: {
  dir: Dir; x: number; y: number; frame: number; now: number; calm: boolean;
}) {
  p.sprite(heroSprite(dir, frame, now, calm), x, y - HERO_ABOVE_TILE, 0, H);
}
