import type { Standing } from '../shadows';
import { drawing, mirror } from '../drawing';
import type { Painter, Sprite } from '../sprites';
import type { Dir } from '../space';
import type { CatPose } from './cat';
import type { PetView } from './pet';

// A small gray tabby with a white chest and white paws. The letters are colors in hero.ts.
const W = 22, H = 22;
const FLOOR = 14; // the row its paws stand on; only a hanging tail goes below
const MIDDLE = 11;

const HEADS = {
  down: [
    '.g.....g.',
    '.gn...ng.',
    '.ggrgrgg.',
    'gggggrggg',
    'ggegggegg',
    'rggwnwggr',
    '.gwwwwwg.',
  ],
  up: [
    '.g.....g.',
    '.gg...gg.',
    '.ggrgrgg.',
    'gggrgrggg',
    'ggggrgggg',
    'rgggggggr',
    '.ggggggg.',
  ],
  right: [
    '.g....g..',
    '.gg..gng.',
    '.grgrgrg.',
    'grggggggg',
    'gggggeggeg',
    'rgggggwwnw',
    '.gggggwww.',
  ],
};
const headOf = (look: Dir, shut: boolean): Sprite => {
  const rows = HEADS[look === 'left' ? 'right' : look].map(row => row.padEnd(look === 'left' || look === 'right' ? 10 : 9, '.'));
  const head = shut ? rows.map(row => row.replaceAll('e', 'r')) : rows;
  return look === 'left' ? mirror(head) : head;
};

const TURN = Math.PI * 2;

function walking(dir: 'right' | 'up' | 'down', stride: number, stretched = false): Sprite {
  const g = drawing(W, H);
  const swing = stretched ? 1 : Math.cos(stride * TURN * 2);
  const lift = (phase: number) => (!stretched && Math.sin(stride * TURN * 2 + phase) > 0.5 ? 1 : 0);
  if (dir === 'right') {
    // The far legs first. Legs across from each other move together.
    for (const [x, phase, cloth, paw] of [[12, Math.PI, 'ff', 'vv'], [5, 0, 'ff', 'vv'], [11, 0, 'gg', 'ww'], [6, Math.PI, 'gg', 'ww']] as const) {
      const s = stretched ? (x > 8 ? 2 : -2) : Math.round((phase ? -swing : swing) * 1.4), up = lift(phase);
      g.stamp([cloth], x + Math.round(s / 2), FLOOR - 2);
      g.stamp([cloth, paw].slice(up), x + s, FLOOR - 1);
    }
    g.stamp(['.rgrgrgg.', 'ggrgrgggg', 'ggggggggg', '.fffffww.'], 5, FLOOR - 6);
    // The tail is up, and its tip sways.
    const tip = Math.sin(stride * TURN) > 0 ? 1 : 0;
    g.stamp(stretched ? ['rgg'] : [tip ? 'r..' : '.r.', '.g.', '.g.', '.gg', '..g'], stretched ? 2 : 3, stretched ? FLOOR - 6 : FLOOR - 10);
    g.stamp(headOf('right', false), 11, FLOOR - 11 + (lift(0) ? 0 : 1));
  } else {
    const back = dir === 'up', bob = Math.abs(swing) > 0.7 ? 0 : 1;
    if (!back) g.stamp(['r', 'g', 'g'], MIDDLE + 3, FLOOR - 12 + bob);
    [0, 1].forEach(side => {
      const raised = side ? swing > 0.3 : swing < -0.3;
      g.stamp(raised ? ['gg', back ? 'ff' : 'ww'] : ['gg', 'gg', back ? 'ff' : 'ww'], side ? MIDDLE + 1 : MIDDLE - 3, FLOOR - 2);
    });
    if (back) g.stamp(headOf('up', false), MIDDLE - 5, FLOOR - 11 + bob);
    g.stamp(back ? ['.grgrg.', 'ggrgrgg', 'ggrgrgg', 'ggggggg'] : ['.gwwwg.', 'ggwwwgg', 'gggwggg'], MIDDLE - 4, FLOOR - (back ? 6 : 4));
    if (back) g.stamp([swing > 0 ? 'ror.' : '.ror', swing > 0 ? 'rgr.' : '.rgr', 'rgr.', '.r..'], MIDDLE - 2, FLOOR - 6 + bob);
    else g.stamp(headOf('down', false), MIDDLE - 5, FLOOR - 10 + bob);
  }
  return g.outlined();
}

const SEAT = ['..ggggg..', '.ggwwwgg.', '.ggwwwgg.', 'gggwwwggg', 'ggwwgwwgg'];

function sitting(look: Dir, shut: boolean, tail: number, paw: number | null = null): Sprite {
  const g = drawing(W, H);
  g.stamp(tail ? ['..r', '..g', 'ggg'] : ['...', '..r', 'ggg'], MIDDLE + 3, FLOOR - 2);
  g.stamp(SEAT, MIDDLE - 5, FLOOR - 4);
  g.stamp(headOf(look, shut), MIDDLE - 5 - (look === 'left' ? 1 : 0), FLOOR - 11 + (paw === null ? 0 : 1));
  if (paw !== null) g.stamp(['.vv.', 'vwwv', 'vwgg', '.fgg'], MIDDLE, FLOOR - 7 + paw);
  return g.outlined();
}

// Seen from behind: on the window sill with its tail hanging down, or on the floor without `tail`.
function watching(look: Dir, tail: number | null): Sprite {
  const g = drawing(W, H);
  g.stamp(['..grgrg..', '.ggrgrgg.', '.ggrgrgg.', 'gggrgrggg', 'ggggggggg'], MIDDLE - 5, FLOOR - 4);
  g.stamp(headOf(look, false), MIDDLE - 5 - (look === 'left' ? 1 : 0), FLOOR - 11);
  if (tail === null) g.stamp(['..r', '..g', 'ggg'], MIDDLE + 3, FLOOR - 2);
  else g.stamp(['.g.', '.g.', '.g.', ['g..', '.g.', '..g'][tail], ['r..', '.r.', '..r'][tail]], MIDDLE - 2, FLOOR);
  return g.outlined();
}

function loafing(shut: boolean, breath: number): Sprite {
  const g = drawing(W, H);
  g.stamp(['..ggggggg..', '.ggggggggg.', 'ggggggggggg', '.gggwwwggg.'], MIDDLE - 6, FLOOR - 3);
  g.stamp(headOf('down', shut), MIDDLE - 5, FLOOR - 9 + breath);
  return g.outlined();
}

// Curled up with its head on the tail, to the right.
function sleeping(breath: number): Sprite {
  const g = drawing(W, H);
  const body = ['...rgrgrg....', '.ggrgrgrgg...', 'gggrgrggggg..', 'ggggggggggggg', 'ggggggggggggg', '.fgggggggggg.'];
  g.stamp(breath ? [body[0], body[1], body[1], ...body.slice(2)] : body, 3, FLOOR - 5 - breath);
  g.stamp(headOf('down', true), 10, FLOOR - 6);
  g.stamp(['gggrggrgr'], 5, FLOOR);
  return g.outlined();
}

// First the front low and the back high, as a cat does after a nap.
function stretching(): Sprite {
  const g = drawing(W, H);
  g.stamp(['ff', 'ff', 'ff', 'vv'], 5, FLOOR - 3);
  g.stamp(['gg', 'gg', 'gg', 'ww'], 6, FLOOR - 3);
  g.stamp(['.r', '.g', 'gg', 'g.'], 3, FLOOR - 11);
  g.stamp(['.rgr......', 'ggrgrg....', 'gggrgrgg..', '.gggggrggg', '....gggggg'], 4, FLOOR - 7);
  g.stamp(['ggggww'], 13, FLOOR);
  g.stamp(headOf('right', true), 11, FLOOR - 7);
  return g.outlined();
}

// Ready to jump, with its back end moving from side to side.
function crouching(wiggle: number): Sprite {
  const g = drawing(W, H);
  g.stamp([wiggle ? 'r..' : '...', wiggle ? '.g.' : 'r..', '.gg'], 2, FLOOR - 5);
  g.stamp(['.rgrgrg..', 'ggrgrgggg', 'ggggggggg', 'gggggggww'], 4 + wiggle, FLOOR - 4);
  g.stamp(['ww'], 5, FLOOR);
  g.stamp(['gww'], 12, FLOOR);
  g.stamp(headOf('right', false), 11, FLOOR - 7);
  return g.outlined();
}

// Its head goes down to the bowl, to the right.
function eating(bite: number): Sprite {
  const g = drawing(W, H);
  for (const [x, cloth, paw] of [[12, 'ff', 'vv'], [5, 'ff', 'vv'], [11, 'gg', 'ww'], [6, 'gg', 'ww']] as const) g.stamp([cloth, cloth, paw], x, FLOOR - 2);
  g.stamp(['.rgrgrg..', 'ggrgrgggg', 'ggggggggg', '.fffffgg.'], 5, FLOOR - 6);
  g.stamp(['r..', '.g.', '.gg'], 2, FLOOR - 8);
  g.stamp(headOf('right', true), 11, FLOOR - 7 + bite);
  return g.outlined();
}

// Each picture is drawn once.
const drawn = new Map<string, Sprite>();
function once(key: string, draw: () => Sprite, flip = false): Sprite {
  const name = `${key}${flip}`;
  let sprite = drawn.get(name);
  if (!sprite) {
    sprite = flip ? mirror(draw()) : draw();
    drawn.set(name, sprite);
  }
  return sprite;
}

const WALK_FRAMES = 16;

export function catSprite({ pose, dir, look, time, stride }: PetView<CatPose>): Sprite {
  const flip = dir === 'left', way = flip ? 'right' : dir;
  const every = (ms: number, frames: number) => Math.floor(time / ms) % frames;
  const blink = time % 3100 > 2960;
  switch (pose) {
    case 'walk': {
      const frame = Math.floor(stride * WALK_FRAMES) % WALK_FRAMES;
      return once(`walk ${way} ${frame}`, () => walking(way, frame / WALK_FRAMES), flip);
    }
    case 'jump': return once(`jump ${way}`, () => walking(way, 0, true), flip);
    case 'sit': {
      if (look === 'up') return once('sit up', () => watching('up', null));
      const tail = time % 2600 > 2100 ? 1 : 0;
      return once(`sit ${look} ${blink} ${tail}`, () => sitting(look, blink, tail));
    }
    case 'wash': {
      const paw = every(260, 2);
      return once(`wash ${paw}`, () => sitting('down', true, 0, paw));
    }
    case 'watch': {
      const tail = [0, 1, 2, 1][every(420, 4)];
      return once(`watch ${look} ${tail}`, () => watching(look, tail));
    }
    case 'loaf': {
      const shut = time % 4000 > 2200, breath = every(1500, 2);
      return once(`loaf ${shut} ${breath}`, () => loafing(shut, breath));
    }
    case 'sleep': {
      const breath = every(1700, 2);
      return once(`sleep ${breath}`, () => sleeping(breath), flip);
    }
    case 'eat': {
      const bite = every(280, 2);
      return once(`eat ${bite}`, () => eating(bite), flip);
    }
    case 'stretch': return once('stretch', stretching, flip);
    case 'crouch': {
      if (dir === 'up' || dir === 'down') return once(`walk ${dir} 2`, () => walking(dir, 2 / WALK_FRAMES));
      const wiggle = every(150, 2);
      return once(`crouch ${wiggle}`, () => crouching(wiggle), flip);
    }
  }
}

export function catShadow({ x, y, dir, pose }: PetView<CatPose>): Standing | null {
  if (pose === 'jump' || pose === 'watch') return null;
  return { x, y, wide: dir === 'left' || dir === 'right' || pose === 'loaf' ? 15 : 9, high: 9 };
}

export function paintCat(p: Painter, view: PetView<CatPose>) {
  const { x, y, dir } = view;
  p.sprite(catSprite(view), x - (dir === 'left' ? W - MIDDLE : MIDDLE), y - FLOOR, 0, H);
}
