import type { Standing } from '../shadows';
import { drawing, mirror } from '../drawing';
import type { Painter, Sprite } from '../sprites';
import type { Dir } from '../space';
import type { CatPose } from './cat';
import { TURNS, ahead, type Look } from './gaze';
import type { PetView } from './pet';

// A Himalayan: long cream fur, a flat face with blue eyes, and dark points, which are its face, ears, legs and tail. The
// letters are colors in hero.ts.
const TURN = Math.PI * 2;
const W = 25, H = 22;
const FLOOR = 14; // the row its paws stand on; only a hanging tail goes below
const MIDDLE = 12;

// The head from any side, from towards us (0) to away from us (8); the other side is the mirror image. Its face is a dark
// mask that moves over the fur as it turns: where that starts, and the columns of the ears, the eyes and the nose.
const FUR = ['.ccccccccc.', '.ccccccccc.', '.ccccccccc.', 'ccccccccccc', 'ccccccccccc', 'CcccccccccC', '.CcCcccCcC.'];
const FACES: { ears: [number, number]; mask: Sprite; from: number; eyes: number[]; nose?: number }[] = [
  { ears: [1, 8], mask: ['..uuu..', '.uuuuu.', 'uuuuuuu', 'uuuuuuu', '.uuuuu.'], from: 2, eyes: [3, 7], nose: 5 },
  { ears: [1, 8], mask: ['..uuu..', '.uuuuu.', 'uuuuuuu', 'uuuuuuu', '.uuuuu.'], from: 3, eyes: [4, 8], nose: 7 },
  { ears: [1, 8], mask: ['..uuu.', '.uuuuu', 'uuuuuu', 'uuuuuu', '.uuuuu'], from: 5, eyes: [6, 9], nose: 9 },
  { ears: [1, 7], mask: ['..uuu', '.uuuu', 'uuuuu', 'uuuuu', '.uuuu'], from: 6, eyes: [7, 10], nose: 10 },
  { ears: [1, 7], mask: ['..uuu', '.uuuu', 'uuuuu', 'uuuuu', '.uuuu'], from: 6, eyes: [8], nose: 11 },
  { ears: [2, 8], mask: ['..uu', '.uuu', '.uuu', 'uuuu', '.uuu'], from: 7, eyes: [9], nose: 11 },
  { ears: [3, 8], mask: ['..u', '.uu', 'uuu', 'uuu', '.uu'], from: 8, eyes: [], nose: 11 },
  { ears: [2, 8], mask: ['..', '.u', 'uu', 'uu', '.u'], from: 9, eyes: [] },
  { ears: [1, 8], mask: [], from: 0, eyes: [] },
];
function headOf({ turn, tilt, eyes, lids }: Look): Sprite {
  if (turn > TURNS / 2) return mirror(headOf({ turn: TURNS - turn, tilt, eyes: -eyes as Look['eyes'], lids }));
  const { ears, mask, from, eyes: columns, nose } = FACES[turn];
  // One column more on both sides, for a nose that sticks out.
  const cells = FUR.map(row => ['.', ...row, '.']), top = 2 - tilt;
  const put = (x: number, y: number, color: string, anywhere = false) => {
    if (cells[y] && (anywhere || (cells[y][x + 1] ?? '.') !== '.')) cells[y][x + 1] = color;
  };
  // Between the ears it is open, and less so when it looks down and shows the top of its head.
  for (let x = 1; x < 10; x++) if (tilt >= 0 || x < 3 || x > 7) cells[0][x + 1] = '.';
  mask.forEach((row, y) => [...row].forEach((color, x) => { if (color !== '.') put(from + x, top + y, color); }));
  // From behind, the ears come down when it looks up.
  const low = turn > 5 && tilt > 0 ? 1 : 0;
  if (low) cells[0].fill('.');
  ears.forEach(x => [0, 1].forEach(dx => [0, 1].forEach(y => put(x + dx, y + low, y && dx ? 'U' : 'u', true))));
  for (const column of columns) {
    const x = Math.min(10, column + eyes);
    put(x, top + 1, lids ? 'u' : 'l');
    put(x, top + 2, lids === 2 ? 'U' : 'l');
  }
  if (nose !== undefined) put(nose, top + 3, 'N', true);
  return cells.map(row => row.join(''));
}
const keyOf = ({ turn, tilt, eyes, lids }: Look) => `${turn} ${tilt} ${eyes} ${lids}`;
const facing = (dir: Dir, shut = false, tilt: Look['tilt'] = 0) => headOf({ ...ahead(dir), tilt, lids: shut ? 2 : 0 });
// It leans a little to where it looks.
const lean = ({ turn }: Look) => Math.round(Math.sin(turn / TURNS * TURN) * 0.8);
const HEAD_X = MIDDLE - 7; // of a head in the middle
const BODY_X = MIDDLE - 6;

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
    g.stamp(facing('right'), 11, FLOOR - 11 + (lift(0) ? 0 : 1));
  } else {
    const back = dir === 'up', bob = Math.abs(swing) > 0.7 ? 0 : 1;
    if (!back) g.stamp(['.uu', 'uuu', 'uuU', 'uU.'], MIDDLE + 3, FLOOR - 13 + bob);
    [0, 1].forEach(side => {
      const raised = side ? swing > 0.3 : swing < -0.3, leg = back ? 'UU' : 'uu';
      g.stamp(raised ? [leg, leg] : [leg, leg, leg], side ? MIDDLE + 1 : MIDDLE - 4, FLOOR - 2);
    });
    if (back) g.stamp(facing('up'), HEAD_X, FLOOR - 11 + bob);
    g.stamp(back ? ['.ccccccc.', 'ccccccccc', 'ccccccccc', 'ccccccccc', 'CcCcccCcC'] : ['.ciiiiic.', 'cciiiiicc', 'CcciiiccC'], MIDDLE - 5, FLOOR - (back ? 6 : 4));
    if (back) g.stamp([swing > 0 ? 'uuu.' : '.uuu', 'UuuU', 'UuuU', 'UuuU', '.UU.'], MIDDLE - 2, FLOOR - 7 + bob);
    else g.stamp(facing('down'), HEAD_X, FLOOR - 10 + bob);
  }
  return g.outlined();
}

function sitting(look: Look, tail: number, paw: number | null = null): Sprite {
  const g = drawing(W, H);
  g.stamp(tail ? ['.uu', 'uuu', 'uuU'] : ['...', 'uu.', 'uuu'], MIDDLE + 5, FLOOR - 2);
  g.stamp(['..ciiiiic..', '.cciiiiicc.', '.cciiiiicc.', 'cccciiicccc', 'CcuuCcCuucC'], BODY_X, FLOOR - 4);
  g.stamp(headOf(look), HEAD_X + lean(look), FLOOR - 11 + (look.tilt < 0 ? 1 : 0) + (paw === null ? 0 : 1));
  if (paw !== null) g.stamp(['.UU.', 'UuuU', 'Uuuc', '.Ccc'], MIDDLE + 1, FLOOR - 7 + paw);
  return g.outlined();
}

// Seen from behind: on the window sill with its tail hanging down, or on the floor without `tail`.
function watching(look: Look, tail: number | null): Sprite {
  const g = drawing(W, H);
  g.stamp(['..ccccccc..', '.ccccccccc.', '.ccccccccc.', 'ccccccccccc', 'CcCccCccCcC'], BODY_X, FLOOR - 4);
  g.stamp(headOf(look), HEAD_X + lean(look), FLOOR - 11 + (look.tilt < 0 ? 1 : 0));
  if (tail === null) g.stamp(['uu.', 'uuu'], MIDDLE + 5, FLOOR - 1);
  else g.stamp(['.uu..', '.uuu.', '.uuu.', ['uuu..', '.uuu.', '..uuu'][tail], ['UuU..', '.UuU.', '..UuU'][tail], ['.U...', '..U..', '...U.'][tail]], MIDDLE - 3, FLOOR);
  return g.outlined();
}

function loafing(look: Look, breath: number): Sprite {
  const g = drawing(W, H);
  g.stamp(['..ccccccccc..', '.ccccccccccc.', 'ccccciiiccccc', 'CcCcciiiccCcC'], MIDDLE - 7, FLOOR - 3);
  g.stamp(['uuuu', '.uuU'], MIDDLE + 3, FLOOR - 1);
  g.stamp(headOf(look), HEAD_X + lean(look), FLOOR - 9 + (look.lids === 2 ? breath : 0));
  return g.outlined();
}

// Curled up with its head on the tail, to the right.
function sleeping(breath: number): Sprite {
  const g = drawing(W, H);
  const body = ['...ccccccc....', '.cccccccccc...', 'cccccccccccc..', 'cccccccccccccc', 'cCcccccccccccc', '.CcCcccccccCc.'];
  g.stamp(breath ? [body[0], body[1], body[1], ...body.slice(2)] : body, 2, FLOOR - 5 - breath);
  g.stamp(facing('down', true), 10, FLOOR - 6);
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
  g.stamp(facing('right', true), 11, FLOOR - 7);
  return g.outlined();
}

// Ready to jump, with its back end moving from side to side.
function crouching(wiggle: number): Sprite {
  const g = drawing(W, H);
  g.stamp(['uu..', 'uuu.', '.Uuu'], 1, FLOOR - 5 - wiggle);
  g.stamp(['.cccccccc.', 'cccccccccc', 'cccccccccc', 'CcCcccCcic'], 4 + wiggle, FLOOR - 4);
  g.stamp(['uuu'], 6, FLOOR);
  g.stamp(['uuu'], 13, FLOOR);
  g.stamp(facing('right'), 11, FLOOR - 7);
  return g.outlined();
}

// Its head goes down to the bowl, to the right.
function eating(bite: number): Sprite {
  const g = drawing(W, H);
  for (const [x, leg] of [[13, 'UU'], [6, 'UU'], [12, 'uu'], [7, 'uu']] as const) g.stamp([leg, leg, leg], x, FLOOR - 2);
  g.stamp(['.cccccccc.', 'cccccccccc', 'cccccccccc', 'CccCcccccc', '.CcCCcCcC.'], 5, FLOOR - 7);
  g.stamp(['uu..', 'uuu.', '.Uuu'], 1, FLOOR - 7);
  g.stamp(facing('right', true), 11, FLOOR - 7 + bite);
  return g.outlined();
}

// Cleans the fur on its side, with one hind leg up.
function licking(up: number): Sprite {
  const g = drawing(W, H);
  g.stamp(['.uu', 'uuu', 'uuU'], MIDDLE - 9, FLOOR - 2);
  g.stamp(['..ccccccc..', '.ccccccccc.', '.cciiiiccc.', 'ccciiiicccc', 'CcuuCcCcccC'], BODY_X, FLOOR - 4);
  g.stamp(['..uu', '..uu', '.ccu', 'ccc.', 'ccC.'], MIDDLE + 5, FLOOR - 8);
  g.stamp(headOf({ turn: 2, tilt: -1, eyes: 0, lids: 2 }), HEAD_X + 1, FLOOR - 9 - up);
  if (!up) g.stamp(['bb'], HEAD_X + 11, FLOOR - 3);
  return g.outlined();
}

// A hind leg is quick behind its ear.
function scratching(kick: number): Sprite {
  const g = drawing(W, H);
  g.stamp(['.uu', 'uuu', 'uuU'], MIDDLE - 9, FLOOR - 2);
  g.stamp(['..ccccccc..', '.cciiiiccc.', '.cciiiiccc.', 'ccciiiccccc', 'CcuuCuuCccC'], BODY_X, FLOOR - 4);
  g.stamp(headOf({ turn: 14, tilt: 0, eyes: 0, lids: 2 }), HEAD_X - 1, FLOOR - 10 + kick);
  g.stamp(kick ? ['.uu.', '.uuu', '..cc', '.ccc'] : ['uu..', 'uuu.', '.ucc', '.ccc'], MIDDLE + 4, FLOOR - 7 + kick);
  return g.outlined();
}

// Pushes with one front paw and then the other, half asleep.
function kneading(paw: number): Sprite {
  const g = drawing(W, H);
  g.stamp(['uuuu', '.uuU'], MIDDLE + 4, FLOOR - 2);
  g.stamp(['..ccccccccc..', '.ccccccccccc.', 'ccccciiiccccc', 'CcCcciiiccCcC'], MIDDLE - 7, FLOOR - 4);
  g.stamp(headOf({ ...ahead('down'), tilt: -1, lids: 1 }), HEAD_X, FLOOR - 10 + paw);
  [MIDDLE - 4, MIDDLE + 1].forEach((x, i) => g.stamp(i === paw ? ['uu', 'uu'] : ['uu', 'uu', 'uu'], x, FLOOR - 2));
  return g.outlined();
}

function yawning(wide: boolean): Sprite {
  const g = drawing(W, H);
  g.stamp(['...', 'uu.', 'uuu'], MIDDLE + 5, FLOOR - 2);
  g.stamp(['..ciiiiic..', '.cciiiiicc.', '.cciiiiicc.', 'cccciiicccc', 'CcuuCcCuucC'], BODY_X, FLOOR - 4);
  g.stamp(headOf({ ...ahead('down'), tilt: 1, lids: 2 }), HEAD_X, FLOOR - 11);
  g.stamp(wide ? ['ooo', 'obo', 'bbb'] : ['ooo'], HEAD_X + 5, FLOOR - 6);
  return g.outlined();
}

// On its side, with its legs towards us and its head to the right.
function lying(breath: number, head: Sprite): Sprite {
  const g = drawing(W, H);
  const body = ['...ccccccc..', '.cccccccccc.', 'cccccccccccc', 'cciiiiiiiicc', 'CcciiiiiiccC'];
  g.stamp(['.uu..', 'uuuu.', '.Uuuu'], 1, FLOOR - 3);
  g.stamp(breath ? [body[0], body[1], ...body.slice(1)] : body, 4, FLOOR - 5 - breath);
  for (const [x, leg] of [[5, 'uu'], [8, 'UU'], [12, 'uu'], [15, 'UU']] as const) g.stamp([leg, leg, leg], x, FLOOR - 1);
  g.stamp(head, 11, FLOOR - 8);
  return g.outlined();
}

// On its back, with its paws in the air and its head upside down, from side to side.
function belly(sway: number): Sprite {
  const g = drawing(W, H);
  g.stamp(['.uu..', 'uuuu.', '.Uuuu'], 1, FLOOR - 2);
  g.stamp(['..iiiiiiii..', '.iiiiiiiiic.', 'ciiiiiiiiicc', 'cccccccccccc', 'CcCccccCccC.'], 4, FLOOR - 4);
  for (const [x, leg, by] of [[5, 'uu', sway], [8, 'UU', -sway], [11, 'uu', sway]] as const) {
    g.stamp([leg], x + by, FLOOR - 7);
    g.stamp([leg, 'cc'], x, FLOOR - 6);
  }
  g.stamp([...headOf({ ...ahead('down'), eyes: sway as Look['eyes'] })].reverse(), 11 + (sway > 0 ? 1 : 0), FLOOR - 6);
  return g.outlined();
}

// Strikes at something on the floor, to the right.
function batting(paw: number): Sprite {
  const g = drawing(W, H);
  g.stamp(['uu..', 'uuu.', '.Uuu'], 1, FLOOR - 8);
  g.stamp(['.cccccccc.', 'cccccccccc', 'cccccccccc', 'CccCcccccc', '.CcCCcCcC.'], 4, FLOOR - 6);
  for (const x of [5, 7]) g.stamp(['uu', 'uu'], x, FLOOR - 1);
  g.stamp(headOf({ turn: 3, tilt: -1, eyes: 0, lids: 0 }), 9, FLOOR - 9);
  g.stamp(paw ? ['cuu.', '..uu', '..uu'] : ['cc..', '.uuu', '..uu'], 18, FLOOR - (paw ? 4 : 2));
  g.stamp(['uu', 'uu'], 14, FLOOR - 1);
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

// Round and round after its tail, as if it walked.
const spinning = (view: PetView<CatPose>): PetView<CatPose> => (view.pose === 'spin'
  ? { ...view, pose: 'walk', dir: (['right', 'down', 'left', 'up'] as const)[Math.floor(view.time / 130) % 4], stride: view.time / 520 % 1 } : view);

export function catSprite({ pose, dir, look, time, stride }: PetView<CatPose>): Sprite {
  const flip = dir === 'left', way = flip ? 'right' : dir;
  const every = (ms: number, frames: number) => Math.floor(time / ms) % frames;
  switch (pose) {
    case 'walk': {
      const frame = Math.floor(stride * WALK_FRAMES) % WALK_FRAMES;
      return once(`walk ${way} ${frame}`, () => walking(way, frame / WALK_FRAMES), flip);
    }
    case 'jump': return once(`jump ${way}`, () => walking(way, 0, true), flip);
    case 'sit': {
      if (dir === 'up') return once(`sit up ${keyOf(look)}`, () => watching(look, null));
      const tail = time % 17_000 > 15_800 ? 1 : 0;
      return once(`sit ${keyOf(look)} ${tail}`, () => sitting(look, tail));
    }
    case 'wash': {
      const paw = every(420, 2);
      return once(`wash ${paw}`, () => sitting({ ...ahead('down'), tilt: -1, lids: 2 }, 0, paw));
    }
    case 'watch': {
      const tail = time % 26_000 > 22_000 ? [2, 1, 0, 1][every(500, 4)] : 1;
      return once(`watch ${keyOf(look)} ${tail}`, () => watching(look, tail));
    }
    case 'loaf': {
      const breath = every(2600, 2);
      return once(`loaf ${keyOf(look)} ${breath}`, () => loafing(look, breath));
    }
    case 'sleep': {
      const breath = every(2300, 2);
      return once(`sleep ${breath}`, () => sleeping(breath), flip);
    }
    case 'eat': {
      const bite = every(380, 2);
      return once(`eat ${bite}`, () => eating(bite), flip);
    }
    case 'lick': {
      const up = [0, 1, 0, 1, 0, 1, 1, 1][every(260, 8)];
      return once(`lick ${up}`, () => licking(up), flip);
    }
    case 'scratch': {
      const kick = every(110, 2);
      return once(`scratch ${kick}`, () => scratching(kick), flip);
    }
    case 'knead': {
      const paw = every(620, 2);
      return once(`knead ${paw}`, () => kneading(paw));
    }
    case 'yawn': {
      const wide = time > 350 && time < 1500;
      return once(`yawn ${wide}`, () => yawning(wide));
    }
    case 'sprawl': {
      const breath = every(2300, 2);
      return once(`sprawl ${breath}`, () => lying(breath, facing('down', true)), flip);
    }
    case 'roll': {
      // First on its side, then over on its back, where it wriggles, and back.
      const step = every(420, 9), sway = [0, 1, 0, -1, 0, 1, 0][step - 1];
      return sway === undefined ? once('roll side', () => lying(0, facing('down')), flip) : once(`roll ${sway}`, () => belly(sway), flip);
    }
    case 'bat': {
      const paw = [0, 1, 0, 1, 0, 0, 0, 1, 0, 0][every(170, 10)];
      return once(`bat ${paw}`, () => batting(paw), flip);
    }
    case 'spin': return catSprite(spinning({ pose, dir, look, time, stride } as PetView<CatPose>));
    case 'stretch': return once('stretch', stretching, flip);
    case 'crouch': {
      if (dir === 'up' || dir === 'down') return once(`walk ${dir} 2`, () => walking(dir, 2 / WALK_FRAMES));
      const wiggle = every(150, 2);
      return once(`crouch ${wiggle}`, () => crouching(wiggle), flip);
    }
  }
}

export function catShadow(view: PetView<CatPose>): Standing | null {
  const { x, y, dir, pose } = spinning(view);
  if (pose === 'jump' || pose === 'watch') return null;
  return { x, y, wide: dir === 'left' || dir === 'right' || pose === 'loaf' ? 15 : 9, high: 9 };
}

export function paintCat(p: Painter, view: PetView<CatPose>) {
  const { x, y, dir } = spinning(view);
  p.sprite(catSprite(view), x - (dir === 'left' ? W - MIDDLE : MIDDLE), y - FLOOR, 0, H);
}
