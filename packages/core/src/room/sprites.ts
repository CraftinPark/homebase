import { mix, type Sky } from './light';
import type { Dir, ThingName } from './map';

export type Sprite = readonly string[];
export type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

// What an app must be able to draw. `sprite` draws rows `from` up to `to` with the sprite's top left pixel at (x, y).
export interface Painter {
  rect: Rect;
  sprite(sprite: Sprite, x: number, y: number, from: number, to: number): void;
}

// Pixel art as text: one letter is one pixel, '.' is transparent.
export const COLORS: Record<string, string> = {
  o: '#1d1830', h: '#5a2f2a', H: '#b0623c', s: '#f6cba4', S: '#d99a78', e: '#2456b8',
  r: '#e03c48', R: '#a3202f', j: '#2f4b8f', J: '#5478cc', g: '#f2c14e', w: '#f4efe6',
  b: '#6b4226', p: '#454070', n: '#8a5530',
};

const HAIR = [
  '....o....o......', '...oho..oho.o...', '..ohhhoohhhoho..', '..ohHhhhHhhhho..',
  '.ohhHHhhHHhhhho.', '.ohHHhhHHhhhhho.', '.ohhhhHhhhhhhho.',
];
const FRONT = [...HAIR,
  '..ohhshhshhhho..', '..ohsshsssshho..', '..ohsessssesho..', '..oSsessssesSo..', '...osssssssso...',
  '...orrrrrrrro...', '..orRrrrrrrRro..', '.ojJjRrrrrRjJjo.', '.ojojgwwwwgjojo.', '.ojojgwwwwgjojo.',
  '.osojjgwwgjjoso.', '..oobbbggbbboo..', '...opppoopppo...',
];
const BACK = [...HAIR,
  '..ohhhhhhhhhho..', '..ohhHhhhhHhho..', '..ohhhhhhhhhho..', '..oohhhhhhhhoo..', '...oohohhohoo...',
  '...orrrrrrrro...', '..orRrrrrrrRro..', '.ojJjjrrRjjjJjo.', '.ojojjrrRjjjojo.', '.ojojjrRRjjjojo.',
  '.osojjrrjjjjoso.', '..oobbbrbbbboo..', '...opppoopppo...',
];
const SIDE = [
  '...o...o........', '..oho.oho.o.....', '..ohhohhhoho....', '.oohhHhhhhhho...',
  'ohhhHHhhHhhhho..', '.ohHHhhHHhhhhho.', '..ohhhhhhhhhho..',
  '.ohhhhhhshhsho..', '..ohhhhhsssso...', '..ohhhsssseso...', '..oohhsssseso...', '...oohssssso....',
  '...orrrrrrro....', '...orRrrrrRo....', '....ojjrrjo.....', '....ojJJjgo.....', '....ojJJjgo.....',
  '....ojssjgo.....', '....obbbbgo.....', '....opppppo.....',
];

const STAND = ['...opppoopppo...', '...onnnoonnno...', '...onnnoonnno...', '...oooo..oooo...'];
const STEP_L = ['...opppoopppo...', '...onnnoonnno...', '...oooo.onnno...', '........ooooo...'];
const mirror = (rows: Sprite) => rows.map(row => [...row].reverse().join(''));
const STEP_R = mirror(STEP_L);
const SIDE_STAND = ['....opppppo.....', '....onnnno......', '....onnnnno.....', '....ooooooo.....'];
const SIDE_STEP = ['...oppoopppo....', '..onno..onnno...', '..onno..onnnno..', '..oooo..oooooo..'];

// Four frames per direction: stand, step, stand, other step.
const frames = (top: Sprite, a: Sprite, b: Sprite, c: Sprite): Sprite[] => {
  const stand = [...top, ...a];
  return [stand, [...top, ...b], stand, [...top, ...c]];
};

const right = frames(SIDE, SIDE_STAND, SIDE_STEP, SIDE_STEP);
const HERO: Record<Dir, Sprite[]> = {
  down: frames(FRONT, STAND, STEP_L, STEP_R),
  up: frames(BACK, STAND, STEP_L, STEP_R),
  right,
  left: right.map(mirror),
};
const EYES: Record<Dir, number[]> = { down: [5, 10], right: [10], left: [5], up: [] };
const LEGS = 19; // rows from here down stay put while the hero breathes

// The scarf's loose end, waving behind the hero.
function scarf(r: Rect, dir: Dir, x: number, y: number, now: number, moving: boolean) {
  const len = moving ? 9 : 6;
  for (let i = 0; i < len; i++) {
    const wave = Math.round(Math.sin(now / (moving ? 90 : 420) - i * 0.7) * i / 5);
    const color = i % 4 === 3 ? COLORS.R : COLORS.r;
    if (dir === 'left' || dir === 'right') {
      const drop = moving ? Math.floor(i / 4) : Math.floor(i * 0.9);
      r(color, dir === 'right' ? x + 3 - i : x + 12 + i, y + 12 + drop + wave, 1, 3);
    } else if (dir === 'down') r(color, x + 13 + wave, y + 13 + i, 2, 1);
    else r(color, x + 6 + wave, y + 13 + i, 3, 1);
  }
}

// Draws the 16x24 hero with its top left pixel at (x, y).
export function paintHero(p: Painter, { dir, x, y, frame, moving, now, calm }: {
  dir: Dir; x: number; y: number; frame: number; moving: boolean; now: number; calm: boolean;
}) {
  const image = HERO[dir][frame];
  const breath = !moving && !calm && now % 1600 > 800 ? 1 : 0;
  const time = calm ? 0 : now;
  if (dir !== 'up') scarf(p.rect, dir, x, y + breath, time, moving);
  p.sprite(image, x, y, LEGS, image.length);
  p.sprite(image, x, y + breath, 0, LEGS);
  if (dir === 'up') scarf(p.rect, dir, x, y + breath, time, moving);
  if (!calm && now % 3700 < 130) for (const ex of EYES[dir]) p.rect(COLORS.S, x + ex, y + breath + 9, 1, 2);
}

// 3x5 clock digits, row by row.
const DIGITS = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111',
];

const BOOK_COLORS = ['#d9694f', '#e8b04a', '#5a9fd4', '#7fb069', '#a77bca', '#e6dcc8'];
export const SHELF_BOOKS = 39;

// Each painter draws at (x, y), the top left pixel of the furniture's floor tiles.
export const furniture: Record<ThingName, (r: Rect, x: number, y: number, booksRead: number) => void> = {
  shelf(r, x, y, booksRead) {
    r('#5b3622', x, y - 26, 48, 40);
    r('#7a4a2b', x + 1, y - 25, 46, 38);
    for (let row = 0; row < 3; row++) {
      const top = y - 23 + row * 12;
      r('#3a2218', x + 3, top, 42, 10);
      for (let i = 0; i < 13; i++) {
        const n = row * 13 + i;
        if (n >= booksRead) break;
        const height = 7 + (n * 5) % 3;
        r(BOOK_COLORS[(n * 7 + row) % 6], x + 4 + i * 3, top + 10 - height, 2, height);
      }
    }
  },
  desk(r, x, y) {
    r('#5b3622', x + 1, y + 2, 4, 13);
    r('#5b3622', x + 31, y + 2, 16, 13);
    r('#7a4a2b', x + 32, y + 4, 14, 4);
    r('#7a4a2b', x + 32, y + 9, 14, 4);
    r('#e8b04a', x + 38, y + 5, 2, 1);
    r('#e8b04a', x + 38, y + 10, 2, 1);
    r('#94603a', x, y - 6, 48, 8);
    r('#b57a4c', x, y - 6, 48, 2);
    r('#1d1830', x + 11, y - 23, 22, 15);
    r('#2b5f8f', x + 12, y - 22, 20, 12);
    r('#9fe6ff', x + 14, y - 20, 9, 1);
    r('#f2c14e', x + 14, y - 18, 6, 1);
    r('#9fe6ff', x + 16, y - 16, 11, 1);
    r('#e89ac0', x + 16, y - 14, 7, 1);
    r('#1d1830', x + 20, y - 8, 4, 3);
    r('#d8d4e0', x + 14, y - 4, 15, 3);
    r('#e03c48', x + 4, y - 7, 4, 4);
    r('#2b2440', x + 38, y - 5, 6, 1);
    r('#2b2440', x + 41, y - 14, 1, 9);
    r('#e8b04a', x + 37, y - 18, 7, 4);
    r('#fff2c0', x + 37, y - 14, 7, 1);
  },
  lamp(r, x, y) {
    r('#2b2440', x + 4, y + 12, 8, 2);
    r('#2b2440', x + 7, y - 14, 2, 26);
    r('#f0d9a0', x + 4, y - 24, 8, 2);
    r('#f0d9a0', x + 3, y - 22, 10, 4);
    r('#fff2c0', x + 2, y - 18, 12, 4);
  },
  bed(r, x, y) {
    r('#5b3622', x + 1, y - 8, 30, 54);
    r('#7a4a2b', x + 2, y - 7, 28, 8);
    r('#e6dcc8', x + 3, y + 1, 26, 43);
    r('#ffffff', x + 6, y + 3, 20, 9);
    r('#5a6fb5', x + 3, y + 16, 26, 28);
    r('#7387cc', x + 3, y + 16, 26, 4);
  },
  scale(r, x, y) {
    r('#8d8d99', x + 1, y + 3, 14, 12);
    r('#e4e4ea', x + 1, y + 2, 14, 11);
    r('#2b2440', x + 5, y + 4, 6, 3);
    r('#7fe08a', x + 6, y + 5, 4, 1);
  },
  dumbbell(r, x, y) {
    r('#8d8d99', x + 4, y + 8, 8, 2);
    r('#2b2440', x + 1, y + 5, 4, 8);
    r('#2b2440', x + 11, y + 5, 4, 8);
    r('#55507a', x + 2, y + 5, 1, 8);
    r('#55507a', x + 12, y + 5, 1, 8);
  },
  plant(r, x, y) {
    r('#4e8a4a', x + 2, y - 9, 12, 12);
    r('#7fb069', x + 4, y - 11, 4, 9);
    r('#7fb069', x + 9, y - 6, 4, 6);
    r('#b5623f', x + 4, y + 3, 8, 11);
    r('#d9805a', x + 3, y + 3, 10, 3);
  },
};

export const decor = {
  window(r: Rect, x: number, y: number, sky: Sky) {
    r('#7a4a2b', x, y, 44, 30);
    for (let i = 0; i < 26; i++) r(mix(sky.top, sky.bottom, i / 25), x + 2, y + 2 + i, 40, 1);
    if (sky.dark > 0.5) {
      for (const [sx, sy] of [[5, 5], [12, 9], [18, 4], [25, 11], [37, 14], [8, 15], [29, 17]]) r('#ffffff', x + sx, y + sy, 1, 1);
      r('#f4efd0', x + 32, y + 5, 4, 6);
      r('#f4efd0', x + 31, y + 6, 6, 4);
      r('#d5cfae', x + 33, y + 7, 1, 1);
      r('#d5cfae', x + 34, y + 9, 1, 1);
    } else {
      r('#ffffff', x + 6, y + 9, 9, 2);
      r('#ffffff', x + 9, y + 8, 4, 1);
      r('#ffffff', x + 27, y + 12, 8, 2);
      r('#fff2b0', x + 33, y + 5, 4, 4);
    }
    const hill = mix('#7fb069', '#1c2f3c', sky.dark);
    r(hill, x + 2, y + 23, 40, 5);
    r(hill, x + 8, y + 21, 14, 2);
    r('#7a4a2b', x + 21, y + 2, 2, 26);
    r('#7a4a2b', x + 2, y + 14, 40, 1);
    r('#94603a', x - 2, y + 30, 48, 2);
  },
  clock(r: Rect, x: number, y: number, date: Date) {
    r('#1d1830', x, y, 25, 11);
    r('#0c0a16', x + 1, y + 1, 23, 9);
    const text = String(date.getHours()).padStart(2, '0') + String(date.getMinutes()).padStart(2, '0');
    [...text].forEach((d, i) => [...DIGITS[Number(d)]].forEach((bit, n) => {
      if (bit === '1') r('#6ff2d0', x + 3 + i * 4 + (i > 1 ? 4 : 0) + n % 3, y + 3 + Math.floor(n / 3), 1, 1);
    }));
    if (date.getSeconds() % 2 === 0) {
      r('#6ff2d0', x + 12, y + 4, 1, 1);
      r('#6ff2d0', x + 12, y + 6, 1, 1);
    }
  },
  rug(r: Rect, x: number, y: number) {
    r('#a8503f', x, y, 96, 48);
    r('#e8b04a', x + 3, y + 3, 90, 42);
    r('#c4604c', x + 5, y + 5, 86, 38);
    r('#e8b04a', x + 44, y + 20, 8, 8);
  },
};
