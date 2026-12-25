import type { Standing } from '../shadows';
import { drawing, mirror } from '../drawing';
import type { Painter, Sprite } from '../sprites';
import type { Dir } from '../space';
import type { CatPose } from './cat';
import type { PetView } from './pet';

// A Himalayan: long cream fur, a flat face with blue eyes, and dark points, which are its face, ears, legs and tail. The
// letters are colors in hero.ts.
const W = 24, H = 22;
const FLOOR = 14; // the row its paws stand on; only a hanging tail goes below
const MIDDLE = 12;

const HEADS = {
  down: [
    '.uu.....uu.',
    '.uUccccccu.',
    '.cccuuuccc.',
    'cccuuuuuccc',
    'cculuuuluCc',
    'CcuuuNuuucC',
    '.CcuuuuucC.',
  ],
  up: [
    '.uu.....uu.',
    '.uuccccccu.',
    '.ccccccccc.',
    'ccccccccccc',
    'ccccccccccc',
    'CcccCcCcccC',
    '.CcCcccCcC.',
  ],
  right: [
    '.uu....uu..',
    '.uucccccUu.',
    '.ccccccuuc.',
    'cccccuuuuu.',
    'cccccuuluu.',
    'CccccuuuuN.',
    '.CcCcuuuu..',
  ],
};
const headOf = (look: Dir, shut: boolean): Sprite => {
  const rows = HEADS[look === 'left' ? 'right' : look];
  const head = shut ? rows.map(row => row.replaceAll('l', 'U')) : rows;
  return look === 'left' ? mirror(head) : head;
};
const HEAD_X = MIDDLE - 6; // of a head in the middle

const TURN = Math.PI * 2;

function walking(dir: 'right' | 'up' | 'down', stride: number, stretched = false): Sprite {
  const g = drawing(W, H);
  const swing = stretched ? 1 : Math.cos(stride * TURN * 2);
  const lift = (phase: number) => (!stretched && Math.sin(stride * TURN * 2 + phase) > 0.5 ? 1 : 0);
  if (dir === 'right') {
    // The far legs first. Legs across from each other move together.
    for (const [x, phase, leg] of [[13, Math.PI, 'UU'], [6, 0, 'UU'], [12, 0, 'uu'], [7, Math.PI, 'uu']] as const) {
      const s = stretched ? (x > 9 ? 2 : -2) : Math.round((phase ? -swing : swing) * 1.4), up = lift(phase);
      g.stamp([leg], x + Math.round(s / 2), FLOOR - 2);
      g.stamp([leg, leg].slice(up), x + s, FLOOR - 1);
    }
    // Its fur hangs low.
    g.stamp(['.ccccccccc', 'cccccccccc', 'cccccccccc', 'CccCccciic', '.CcCCcCiC.'], 5, FLOOR - 7);
    // The tail is up, a plume whose tip sways.
    const tip = Math.sin(stride * TURN) > 0 ? 0 : 1;
    if (stretched) g.stamp(['uuu.', 'uuuu', '.Uuu'], 1, FLOOR - 7);
    else {
      g.stamp(['uu.', 'uuu'], 1 + tip, FLOOR - 11);
      g.stamp(['uuu.', 'Uuu.', 'Uuuu', '.Uuu'], 2, FLOOR - 9);
    }
    g.stamp(headOf('right', false), 12, FLOOR - 11 + (lift(0) ? 0 : 1));
  } else {
    const back = dir === 'up', bob = Math.abs(swing) > 0.7 ? 0 : 1;
    if (!back) g.stamp(['.uu', 'uuu', 'uuU', 'uU.'], MIDDLE + 3, FLOOR - 13 + bob);
    [0, 1].forEach(side => {
      const raised = side ? swing > 0.3 : swing < -0.3, leg = back ? 'UU' : 'uu';
      g.stamp(raised ? [leg, leg] : [leg, leg, leg], side ? MIDDLE + 1 : MIDDLE - 4, FLOOR - 2);
    });
    if (back) g.stamp(headOf('up', false), HEAD_X, FLOOR - 11 + bob);
    g.stamp(back ? ['.ccccccc.', 'ccccccccc', 'ccccccccc', 'ccccccccc', 'CcCcccCcC'] : ['.ciiiiic.', 'cciiiiicc', 'CcciiiccC'], MIDDLE - 5, FLOOR - (back ? 6 : 4));
    if (back) g.stamp([swing > 0 ? 'uuu.' : '.uuu', 'UuuU', 'UuuU', 'UuuU', '.UU.'], MIDDLE - 2, FLOOR - 7 + bob);
    else g.stamp(headOf('down', false), HEAD_X, FLOOR - 10 + bob);
  }
  return g.outlined();
}

function sitting(look: Dir, shut: boolean, tail: number, paw: number | null = null): Sprite {
  const g = drawing(W, H);
  g.stamp(tail ? ['.uu', 'uuu', 'uuU'] : ['...', 'uu.', 'uuu'], MIDDLE + 5, FLOOR - 2);
  g.stamp(['..ciiiiic..', '.cciiiiicc.', '.cciiiiicc.', 'cccciiicccc', 'CcuuCcCuucC'], HEAD_X, FLOOR - 4);
  g.stamp(headOf(look, shut), HEAD_X, FLOOR - 11 + (paw === null ? 0 : 1));
  if (paw !== null) g.stamp(['.UU.', 'UuuU', 'Uuuc', '.Ccc'], MIDDLE + 1, FLOOR - 7 + paw);
  return g.outlined();
}

// Seen from behind: on the window sill with its tail hanging down, or on the floor without `tail`.
function watching(look: Dir, tail: number | null): Sprite {
  const g = drawing(W, H);
  g.stamp(['..ccccccc..', '.ccccccccc.', '.ccccccccc.', 'ccccccccccc', 'CcCccCccCcC'], HEAD_X, FLOOR - 4);
  g.stamp(headOf(look, false), HEAD_X, FLOOR - 11);
  if (tail === null) g.stamp(['uu.', 'uuu'], MIDDLE + 5, FLOOR - 1);
  else g.stamp(['.uu..', '.uuu.', '.uuu.', ['uuu..', '.uuu.', '..uuu'][tail], ['UuU..', '.UuU.', '..UuU'][tail], ['.U...', '..U..', '...U.'][tail]], MIDDLE - 3, FLOOR);
  return g.outlined();
}

function loafing(shut: boolean, breath: number): Sprite {
  const g = drawing(W, H);
  g.stamp(['..ccccccccc..', '.ccccccccccc.', 'ccccciiiccccc', 'CcCcciiiccCcC'], MIDDLE - 7, FLOOR - 3);
  g.stamp(['uuuu', '.uuU'], MIDDLE + 3, FLOOR - 1);
  g.stamp(headOf('down', shut), HEAD_X, FLOOR - 9 + breath);
  return g.outlined();
}

// Curled up with its head on the tail, to the right.
function sleeping(breath: number): Sprite {
  const g = drawing(W, H);
  const body = ['...ccccccc....', '.cccccccccc...', 'cccccccccccc..', 'cccccccccccccc', 'cCcccccccccccc', '.CcCcccccccCc.'];
  g.stamp(breath ? [body[0], body[1], body[1], ...body.slice(2)] : body, 2, FLOOR - 5 - breath);
  g.stamp(headOf('down', true), 11, FLOOR - 6);
  g.stamp(['uuuu......', 'Uuuuuuuuuu'], 4, FLOOR - 1);
  return g.outlined();
}

// First the front low and the back high, as a cat does after a nap.
function stretching(): Sprite {
  const g = drawing(W, H);
  g.stamp(['CC', 'UU', 'UU', 'UU'], 5, FLOOR - 3);
  g.stamp(['cc', 'uu', 'uu', 'uu'], 7, FLOOR - 3);
  g.stamp(['.uu.', 'uuu.', 'Uuu.', '.Uuu'], 2, FLOOR - 11);
  g.stamp(['.cccc......', 'ccccccc....', 'ccccccccc..', 'CccCccccccc', '.C.CcCccccc'], 4, FLOOR - 8);
  g.stamp(['uuuuuu'], 14, FLOOR);
  g.stamp(headOf('right', true), 12, FLOOR - 7);
  return g.outlined();
}

// Ready to jump, with its back end moving from side to side.
function crouching(wiggle: number): Sprite {
  const g = drawing(W, H);
  g.stamp(['uu..', 'uuu.', '.Uuu'], 1, FLOOR - 5 - wiggle);
  g.stamp(['.cccccccc.', 'cccccccccc', 'cccccccccc', 'CcCcccCcic'], 4 + wiggle, FLOOR - 4);
  g.stamp(['uuu'], 6, FLOOR);
  g.stamp(['uuu'], 13, FLOOR);
  g.stamp(headOf('right', false), 12, FLOOR - 7);
  return g.outlined();
}

// Its head goes down to the bowl, to the right.
function eating(bite: number): Sprite {
  const g = drawing(W, H);
  for (const [x, leg] of [[13, 'UU'], [6, 'UU'], [12, 'uu'], [7, 'uu']] as const) g.stamp([leg, leg, leg], x, FLOOR - 2);
  g.stamp(['.cccccccc.', 'cccccccccc', 'cccccccccc', 'CccCcccccc', '.CcCCcCcC.'], 5, FLOOR - 7);
  g.stamp(['uu..', 'uuu.', '.Uuu'], 1, FLOOR - 7);
  g.stamp(headOf('right', true), 12, FLOOR - 7 + bite);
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
  const blink = time % 7300 > 7150;
  switch (pose) {
    case 'walk': {
      const frame = Math.floor(stride * WALK_FRAMES) % WALK_FRAMES;
      return once(`walk ${way} ${frame}`, () => walking(way, frame / WALK_FRAMES), flip);
    }
    case 'jump': return once(`jump ${way}`, () => walking(way, 0, true), flip);
    case 'sit': {
      if (look === 'up') return once('sit up', () => watching('up', null));
      const tail = time % 17_000 > 15_800 ? 1 : 0;
      return once(`sit ${look} ${blink} ${tail}`, () => sitting(look, blink, tail));
    }
    case 'wash': {
      const paw = every(420, 2);
      return once(`wash ${paw}`, () => sitting('down', true, 0, paw));
    }
    case 'watch': {
      const tail = time % 26_000 > 22_000 ? [2, 1, 0, 1][every(500, 4)] : 1;
      return once(`watch ${look} ${tail}`, () => watching(look, tail));
    }
    case 'loaf': {
      const shut = time % 50_000 > 14_000, breath = every(2600, 2); // dozing, mostly
      return once(`loaf ${shut} ${breath}`, () => loafing(shut, breath));
    }
    case 'sleep': {
      const breath = every(2300, 2);
      return once(`sleep ${breath}`, () => sleeping(breath), flip);
    }
    case 'eat': {
      const bite = every(380, 2);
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
