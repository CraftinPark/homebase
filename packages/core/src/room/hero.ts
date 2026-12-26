import { COSTUMES, type Costume, type CostumeId, type Side } from './costumes';
import { drawing, mirror } from './drawing';
import { FACES, HAIR, lookColors, type HairId, type Look } from './look';
import type { Painter, Sprite } from './sprites';
import type { Dir } from './space';

// The hero, small and cute: a big head on a tiny body in a sweater, trousers and white sneakers, or in a costume. The head,
// the hair and the colors to choose from are in look.ts; the ones here are the first ones. One letter is one pixel; the outline is added around the drawing.
export const COLORS: Record<string, string> = {
  o: '#131118', h: '#29232c', H: '#4a404d', s: '#f8d6b8', e: '#241a20', b: '#f0a898', m: '#c77f70',
  // The cat: cream fur, its shade and its light chest, dark points and their shade, blue eyes, and its nose.
  c: '#efe2cc', C: '#d2bfa3', i: '#fdf7ea', u: '#73543f', U: '#4e392f', l: '#7cc4fa', N: '#a8736a',
  k: '#50535d', K: '#686c78', d: '#3c3f49', p: '#282933', q: '#1c1c24', w: '#f4f1ea', v: '#b5b1ad',
  t: '#e0564a', // a hair tie
};

const SIDE = 2, W = 16 + SIDE * 2, H = 27; // the sides are for tails and capes
const HEAD = 8, BODY = HEAD + 10, FEET = H - 2; // top rows of the head and body, and the row the shoes stand on; above the head is room for hats

interface Pose { walk: number | null; sink: number; blink: boolean } // walk: from 0 to 1, or null to stand

const TURN = Math.PI * 2;
// The body hops up as one leg passes the other; the head follows a moment later, which makes the walk soft.
const hop = (walk: number | null) => (walk !== null && Math.abs(Math.sin(walk * TURN)) > 0.7 ? 1 : 0);
// The head with its hair, as far as a hat or hood lets it out.
function paintHead(g: ReturnType<typeof drawing>, { hat, hood }: Costume, hair: HairId, dir: Side, top: number, blink: boolean) {
  const on = hat?.[dir], brim = on ? on.y + on.rows.length - 1 : -99;
  const isOut = (x: number, y: number) => (hood ? x >= 0 && x < 12 && y >= (x === 0 || x === 11 ? 1 : 0) && y < (x === 0 || x === 11 ? 9 : 10) : y >= brim);
  const put = (rows: Sprite, x: number, y: number) =>
    g.stamp(rows.map((row, dy) => [...row].map((letter, dx) => (isOut(x + dx, y + dy) ? letter : '.')).join('')), 2 + x, top + y);
  put(blink ? FACES[dir].map((row, y) => (y === 6 ? row.replaceAll('e', 's') : row)) : FACES[dir], 0, 0);
  const { over } = HAIR[hair][dir];
  put(over.rows, over.x, over.y);
  if (on) g.stamp(on.rows, 2 + on.x, top + on.y);
}

function draw(costume: Costume, hair: HairId, dir: Side, { walk, sink, blink }: Pose): Sprite {
  const { front, back, long, hood } = costume, { behind } = HAIR[hair][dir];
  const g = drawing(W, H, SIDE);
  const top = HEAD - hop(walk === null ? null : (walk + 1 - 1 / WALK_FRAMES) % 1) + sink;
  const body = BODY - hop(walk) + sink;
  const swing = walk === null ? 0 : Math.cos(walk * TURN); // 1 when the first leg is in front
  const lift = (leg: number) => (walk !== null && (walk + leg / 2) % 1 > 0.55 && (walk + leg / 2) % 1 < 0.95 ? 1 : 0);

  const onBody = (part = back?.[dir]) => part && g.stamp(part.rows, 5 + part.x, body + part.y);

  if (dir !== 'up') onBody();
  if (behind && !hood) g.stamp(behind.rows, 2 + behind.x, top + behind.y);
  if (dir === 'right') {
    [1, 0].forEach(leg => { // the far leg first
      const x = 6 + Math.round((leg ? -swing : swing) * 2), foot = FEET - lift(leg);
      const cloth = leg ? 'qqq' : 'ppp';
      g.stamp([cloth], 6 + Math.round((x - 6) / 2), foot - 2);
      g.stamp([cloth, leg ? 'vvv' : 'www'], x, foot - 1);
    });
    g.stamp(['ppppp'], 5, body + 4);
    if (long) for (let y = body + 4; y < FEET; y++) g.stamp([y < FEET - 1 ? 'pppppp' : 'qppppppq'], y < FEET - 1 ? 5 : 4, y);
    g.stamp(['.kkkk.', 'kkkkkk', 'kkkkkk', 'dddddd'], 5, body);
    onBody(front?.right);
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
    if (long) for (let y = body + 4; y < FEET; y++) g.stamp([y < FEET - 1 ? 'pppppp' : 'qpppqppq'], y < FEET - 1 ? 5 : 4, y);
    g.stamp(['kkkkkk', 'kkkkkk', 'kkkkkk', 'dddddd'], 5, body);
    [0, 1].forEach(side => {
      const forward = (side ? swing : -swing) * toViewer; // arms swing against the legs
      const x = side ? 11 : 3, raised = Math.abs(forward) > 0.5 ? 1 : 0;
      g.stamp([side ? 'k.' : '.k', 'kk', ...(raised ? [] : ['kk']), 'ss'], x, body);
      g.stamp(['d', 'd'], side ? 10 : 5, body + 1);
    });
    onBody(front?.[dir]);
  }
  if (dir === 'up') onBody();
  paintHead(g, costume, hair, dir, top, blink);
  return g.outlined();
}

// Each color gets a letter of its own among all colors, from a part of Unicode without real letters.
const letters = new Map<string, string>();
function letterFor(color: string) {
  let letter = letters.get(color);
  if (!letter) {
    letters.set(color, letter = String.fromCharCode(0xe000 + letters.size));
    COLORS[letter] = color;
  }
  return letter;
}

// Frame 0 stands; the frames after it are one walk of two steps.
export const WALK_FRAMES = 8;

// Pictures are drawn when they are first needed, and kept for what was worn lately.
const KEPT = 60;
const wardrobe = new Map<string, Map<string, Sprite>>();
function drawn(look: Look, id: CostumeId, dir: Dir, pose: Pose): Sprite {
  const outfit = [id, ...Object.values(look)].join(), step = [dir, pose.walk, pose.sink, pose.blink].join();
  const pictures = wardrobe.get(outfit) ?? new Map<string, Sprite>();
  wardrobe.delete(outfit);
  wardrobe.set(outfit, pictures); // the latest last
  if (wardrobe.size > KEPT) wardrobe.delete(wardrobe.keys().next().value!);
  let picture = pictures.get(step);
  if (!picture) {
    const costume = COSTUMES[id], colors: Record<string, string> = { ...lookColors(look), ...costume.colors };
    const plain = dir === 'left' ? mirror(draw(costume, look.hair, 'right', pose)) : draw(costume, look.hair, dir, pose);
    picture = plain.map(row => [...row].map(letter => (colors[letter] ? letterFor(colors[letter]) : letter)).join(''));
    pictures.set(step, picture);
  }
  return picture;
}

export function heroSprite(look: Look, costume: CostumeId, dir: Dir, frame: number, now: number, calm: boolean): Sprite {
  if (frame > 0) return drawn(look, costume, dir, { walk: (frame - 1) / WALK_FRAMES, sink: 0, blink: false });
  return drawn(look, costume, dir, { walk: null, sink: !calm && now % 2400 > 1200 ? 1 : 0, blink: !calm && now % 3700 < 130 });
}

// Asleep in bed, seen from above: the head on the pillow, to the left, and the rest under the blanket. (x, y) is the bed's place.
const PILLOW = { x: 19 - BODY, y: 8 - W / 2 };
const lying = new WeakMap<Sprite, Sprite>();
export function paintSleeper(p: Painter, { look, x, y, now, calm }: { look: Look; x: number; y: number; now: number; calm: boolean }) {
  const standing = drawn(look, 'sweater', 'down', { walk: null, sink: 0, blink: true });
  let turned = lying.get(standing);
  // Rows become columns, down to the chin.
  if (!turned) lying.set(standing, turned = Array.from({ length: W }, (_, i) => standing.slice(0, BODY).map(row => row[i]).join('')));
  p.sprite(turned, x + PILLOW.x, y + PILLOW.y, 0, W);
  // The blanket over the body rises and sinks with each breath.
  const breath = !calm && now % 4200 > 2100 ? 1 : 0;
  p.rect('rgba(255,255,255,.14)', x + 21, y + 4 - breath, 17, 8 + breath);
  p.rect('rgba(255,255,255,.12)', x + 22, y + 4 - breath, 14, 2);
  p.rect('rgba(20,14,40,.22)', x + 21, y + 12, 18, 1);
  if (calm) return;
  for (let i = 0; i < 2; i++) {
    const t = (now / 4200 + i / 2) % 1, color = `rgba(235,240,255,${(0.9 * Math.sin(t * Math.PI)).toFixed(2)})`;
    const left = x + 15 + Math.round(t * 8 + Math.sin(t * 7)), top = y - 5 - Math.round(t * 15);
    for (const [dx, dy, wide] of [[0, 0, 4], [2, 1, 1], [1, 2, 1], [0, 3, 4]]) p.rect(color, left + dx, top + dy, wide, 1);
  }
}

// Draws the hero with the middle of the feet at (x, y).
export function paintHero(p: Painter, { look, costume, dir, x, y, frame, now, calm }: {
  look: Look; costume: CostumeId; dir: Dir; x: number; y: number; frame: number; now: number; calm: boolean;
}) {
  p.sprite(heroSprite(look, costume, dir, frame, now, calm), x - W / 2, y - FEET + 1, 0, H);
}
