import { mix, type Sky } from './light';
import type { Dir, ThingName } from './world';

export type Sprite = readonly string[];
export type Rect = (color: string, x: number, y: number, w: number, h: number) => void;

// What an app must be able to draw. `sprite` draws rows `from` up to `to` with the sprite's top left pixel at (x, y).
export interface Painter {
  rect: Rect;
  sprite(sprite: Sprite, x: number, y: number, from: number, to: number): void;
}

// Pixel art as text: one letter is one pixel, '.' is transparent.
export const COLORS: Record<string, string> = {
  o: '#121117', h: '#211d25', H: '#3d3742', s: '#f1caa7', S: '#d3a07f', e: '#2a1c1c', m: '#bd7a68',
  k: '#50535c', K: '#6b6e78', d: '#3d4048', p: '#2a2b37', w: '#ece9e3',
  q: '#1a1a22', v: '#a9a6a3', // the far leg and shoe, seen from the side
};

// The hero: dark grey sweater, black trousers, and medium long hair, slightly tousled.
const FRONT = [
  '....ooo.ooo.....', '...ohhhohhhoo...', '..ohhHhhhHhhho..', '..ohHhhhHhhhho..',
  '.ohhhhshhhsHhho.', '..ohhshsshshhho.', '..ohhsssssshho..', '.ohhhsesseshho..',
  '..ohhsssssshho..', '..oosssmmsssho..', '....osssssso....', '.....oSSSSo.....',
  '...okkKssKkko...', '..okkkkKKkkkko..', '..okkkkkkkkkko..', '..okdkkkkkkdko..',
  '..okdkkkkkkdko..', '..okdkKkkKkdko..', '..okdkkkkkkdko..', '..osokkkkkkoso..', '....oddddddo....',
];
const BACK = [
  '....ooo.ooo.....', '...ohhhohhhoo...', '..ohhHhhhHhhho..', '..ohHhhhHhhhho..',
  '.ohhhhHhhhhHhho.', '..ohhhhhhHhhhho.', '..ohhHhhhhhhho..', '.ohhhhhhhHhhho..',
  '..ohhhhhhhhhho..', '..ohohhhhhhoho..', '...o.ohhhho.o...', '.....oSSSSo.....',
  '...okkKKKKkko...', '..okkkkkkkkkko..', '..okkkkkkkkkko..', '..okdkkkkkkdko..',
  '..okdkkkkkkdko..', '..okdkkkkkkdko..', '..okdkkkkkkdko..', '..osokkkkkkoso..', '....oddddddo....',
];
const SIDE = [
  '....ooo.oo......', '...ohhhohhoo....', '..ohhhHHhhhho...', '...ohHhhhhhhho..',
  '..ohhhhhhhsho...', '...ohhhhhshso...', '...ohhhhhssso...', '..ohhhhhsseso...',
  '...ohhhsssssso..', '..oohhhsssmso...', '....ohSssssso...', '.....oSSSo......',
  '....okkKKko.....', '...okkkkkkko....', '...okkddkkko....', '...okkdkdkko....',
  '...okkdkdkko....', '...okkdKdkko....', '...okkdkdkko....', '...okkdsdkko....', '....odddddo.....',
];

const mirror = (rows: Sprite) => rows.map(row => [...row].reverse().join(''));
const put = (row: string, x: number, part: string) => row.slice(0, x) + part + row.slice(x + part.length);

// Legs from the front or back; a lifted foot is this many pixels off the ground.
function legs(liftLeft: number, liftRight: number): Sprite {
  return Array.from({ length: 7 }, (_, i) => {
    if (i === 0) return '....oppppppo....';
    const leg = (lift: number) => ['....', 'oppo', 'owwo', 'oooo'][i < 5 - lift ? 1 : i === 5 - lift ? 2 : i === 6 - lift ? 3 : 0];
    return `....${leg(liftLeft)}${leg(liftRight)}....`;
  });
}

// The upper body from the front or back; an arm that swings forward looks a little shorter.
function arms(top: Sprite, left: boolean, right: boolean): Sprite {
  const rows = [...top];
  const hand = 19;
  if (left) {
    rows[hand - 1] = put(rows[hand - 1], 2, 'oso');
    rows[hand] = put(rows[hand], 2, '.oo');
  }
  if (right) {
    rows[hand - 1] = put(rows[hand - 1], 11, 'oso');
    rows[hand] = put(rows[hand], 11, 'oo.');
  }
  return rows;
}

// The upper body from the side, with the hand this many pixels ahead of the hip.
function swing(ahead: number): Sprite {
  return SIDE.map((row, y) => {
    if (y < 14 || y > 19) return row;
    const x = 7 + Math.round(ahead * (y - 14) / 5);
    let out = '...okkkkkkko....';
    if (x - 1 > 3) out = put(out, x - 1, 'd');
    if (x + 1 < 11) out = put(out, x + 1, 'd');
    return put(out, x, y === 19 ? 's' : 'K');
  });
}

// Half a walk from the side: the near leg goes from front to back, and the far leg (q, v) comes forward.
const STRIDE: Sprite[] = [
  ['....opppppo.....', '....oppppppo....', '...oqqoppppo....', '...oqqo.oppo....',
    '..oqqo...oppo...', '..ovvo...owwwo..', '..ooo....ooooo..'],
  ['....opppppo.....', '....opppppo.....', '....oqpppo......', '...oqqoppo......',
    '..oqqo.oppo.....', '..ovo..owwwo....', '...o...ooooo....'],
  ['....opppppo.....', '....opppppo.....', '.....opppo......', '....oqpppo......',
    '...oqqoppo......', '...ovoowwwo.....', '....o.ooooo.....'],
  ['....opppppo.....', '....opppppo.....', '.....oppqqo.....', '....oppooqqo....',
    '....oppo.oqqo...', '....owwo.ovvo...', '....oooo..oo....'],
];
const OTHER_LEG: Record<string, string> = { p: 'q', q: 'p', w: 'v', v: 'w' };
const otherLeg = (rows: Sprite) =>
  rows.map((row, y) => (y === 0 ? row : [...row].map(ch => OTHER_LEG[ch] ?? ch).join('')));
const SIDE_STAND = [
  '....opppppo.....', '....opppppo.....', '.....opppo......', '.....opppo......',
  '.....opppo......', '.....owwwwo.....', '.....oooooo.....',
];

// Frame 0 stands; frames 1 to 8 are one walk of two steps.
export const WALK_FRAMES = 8;
const LIFTS = [1, 2, 2, 1];
const frontFrames = (top: Sprite): Sprite[] => [
  [...top, ...legs(0, 0)],
  ...LIFTS.map(lift => [...arms(top, lift > 1, false), ...legs(0, lift)]),
  ...LIFTS.map(lift => [...arms(top, false, lift > 1), ...legs(lift, 0)]),
];
const right = [
  [...swing(0), ...SIDE_STAND],
  ...[...STRIDE, ...STRIDE.map(otherLeg)].map((rows, i) => [...swing([-3, -2, 0, 2, 3, 2, 0, -2][i]), ...rows]),
];
const HERO: Record<Dir, Sprite[]> = {
  down: frontFrames(FRONT),
  up: frontFrames(BACK),
  right,
  left: right.map(mirror),
};
const EYES: Record<Dir, number[]> = { down: [6, 9], right: [10], left: [5], up: [] };
const EYE_ROW = 7;
const LEGS = FRONT.length; // rows from here down stay put while the body moves
export const HERO_ABOVE_TILE = FRONT.length + SIDE_STAND.length - 15; // how far the hero sticks out above their tile

// Draws the hero with its top left pixel at (x, y).
export function paintHero(p: Painter, { dir, x, y, frame, moving, now, calm }: {
  dir: Dir; x: number; y: number; frame: number; moving: boolean; now: number; calm: boolean;
}) {
  const image = HERO[dir][frame];
  // The body sinks a pixel as a foot lands, or slowly up and down with breathing.
  const down = moving ? (frame - 1) % 4 < 2 : !calm && now % 2400 > 1200;
  const top = y + (down ? 1 : 0);
  p.sprite(image, x, y, LEGS, image.length);
  p.sprite(image, x, top, 0, LEGS);
  if (!calm && now % 3700 < 130) for (const ex of EYES[dir]) p.rect(COLORS.S, x + ex, top + EYE_ROW, 1, 1);
}

// 3x5 clock digits, row by row.
const DIGITS = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111',
];

const BOOK_COLORS = ['#d9694f', '#e8b04a', '#5a9fd4', '#7fb069', '#a77bca', '#e6dcc8'];
export const SHELF_BOOKS = 39;

// Each painter draws at (x, y), the top left pixel of the furniture's floor tiles.
interface Extra {
  books: number; // left for this shelf and those after it
  weeks: number[]; // average weight of each week
  now: number;
}
export const furniture: Record<ThingName, (r: Rect, x: number, y: number, extra: Extra) => void> = {
  shelf(r, x, y, { books }) {
    r('#5b3622', x, y - 26, 48, 40);
    r('#7a4a2b', x + 1, y - 25, 46, 38);
    for (let row = 0; row < 3; row++) {
      const top = y - 23 + row * 12;
      r('#3a2218', x + 3, top, 42, 10);
      for (let i = 0; i < 13; i++) {
        const n = row * 13 + i;
        if (n >= books) break;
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
  fireplace(r, x, y, { now }) {
    r('#6b5a58', x + 4, y - 48, 40, 34);
    r('#7d6a66', x + 6, y - 48, 36, 32);
    r('#94603a', x + 1, y - 18, 46, 4);
    r('#b57a4c', x + 1, y - 18, 46, 1);
    r('#6b5a58', x + 3, y - 14, 42, 27);
    for (let i = 0; i < 6; i++) r('#84716c', x + 4 + (i % 2) * 35, y - 12 + i * 4, 5, 3);
    r('#17101a', x + 11, y - 9, 26, 22);
    r('#5b3622', x + 14, y + 9, 20, 3);
    for (let i = 0; i < 8; i++) {
      const height = 7 + Math.round(4 * Math.sin(now / 130 + i * 2.1) + 3 * Math.sin(i * 0.9));
      r('#e8622c', x + 15 + i * 2, y + 9 - height, 2, height);
      r('#ffc14e', x + 15 + i * 2, y + 9 - Math.floor(height / 2), 2, Math.floor(height / 2));
    }
    r('#e6dcc8', x + 8, y - 23, 3, 5);
    r('#ffc14e', x + 9, y - 25, 1, 2);
    r('#5a9fd4', x + 34, y - 24, 5, 6);
  },
  armchair(r, x, y) {
    r('#5c2f2a', x + 1, y - 13, 30, 28);
    r('#9c4f42', x + 3, y - 12, 26, 15);
    r('#b2604f', x + 5, y - 10, 22, 11);
    r('#c4705c', x + 6, y + 2, 20, 7);
    r('#9c4f42', x + 1, y - 2, 6, 15);
    r('#9c4f42', x + 25, y - 2, 6, 15);
    r('#b2604f', x + 1, y - 2, 6, 2);
    r('#b2604f', x + 25, y - 2, 6, 2);
  },
  sidetable(r, x, y) {
    r('#5b3622', x + 6, y + 3, 4, 10);
    r('#7a4a2b', x + 1, y, 14, 4);
    r('#94603a', x + 1, y, 14, 1);
    r('#2b2440', x + 7, y - 6, 2, 6);
    r('#e8b04a', x + 3, y - 12, 10, 6);
    r('#fff2c0', x + 3, y - 7, 10, 1);
  },
  // The wall chart shows the real weekly averages.
  chart(r, x, y, { weeks }) {
    r('#3a4252', x, y - 28, 64, 38);
    r('#141a26', x + 2, y - 26, 60, 34);
    for (let i = 1; i < 4; i++) r('#263044', x + 4, y - 26 + i * 8, 56, 1);
    r('#5b6a86', x + 4, y - 24, 1, 30);
    r('#5b6a86', x + 4, y + 5, 56, 1);
    const shown = weeks.slice(-12);
    if (shown.length === 0) return;
    const min = Math.min(...shown), range = Math.max(1, Math.max(...shown) - min);
    const at = (i: number) => y + 2 - Math.round((shown[i] - min) / range * 23);
    const step = shown.length > 1 ? 50 / (shown.length - 1) : 0;
    for (let i = 0; i < shown.length - 1; i++) {
      for (let px = Math.round(i * step); px < Math.round((i + 1) * step); px++) {
        const t = px / step - i, ty = Math.round(at(i) + (at(i + 1) - at(i)) * t);
        r('#58b0ff', x + 7 + px, ty, 1, 2);
      }
    }
    shown.forEach((_, i) => r('#d5ecff', x + 6 + Math.round(i * step), at(i) - 1, 3, 3));
  },
  rack(r, x, y) {
    r('#23262f', x + 2, y - 6, 3, 20);
    r('#23262f', x + 43, y - 6, 3, 20);
    for (const [row, size] of [[-2, 5], [7, 7]]) {
      r('#3b404d', x + 2, y + row + 3, 44, 2);
      for (let i = 0; i < 4; i++) {
        const dx = x + 6 + i * 10;
        r('#a9afbd', dx + 2, y + row, 4, 2);
        r('#16181f', dx, y + row + 1 - Math.floor(size / 2), 3, size);
        r('#16181f', dx + 5, y + row + 1 - Math.floor(size / 2), 3, size);
        r('#4b5160', dx, y + row + 1 - Math.floor(size / 2), 1, size);
      }
    }
  },
  treadmill(r, x, y, { now }) {
    r('#1b1d25', x + 3, y + 2, 26, 28);
    r('#343843', x + 6, y + 2, 20, 26);
    for (let i = 0; i < 4; i++) r('#424754', x + 6, y + 3 + (i * 6 + Math.floor(now / 160)) % 24, 20, 1);
    r('#a9afbd', x + 3, y - 12, 2, 22);
    r('#a9afbd', x + 27, y - 12, 2, 22);
    r('#1b1d25', x + 3, y - 18, 26, 9);
    r('#2f8f9c', x + 8, y - 16, 16, 5);
    r('#a8f5ff', x + 10, y - 14, 5, 1);
    r('#e2574f', x + 19, y - 14, 3, 1);
  },
  bench(r, x, y) {
    r('#a9afbd', x + 3, y - 10, 2, 24);
    r('#a9afbd', x + 27, y - 10, 2, 24);
    r('#1b1d25', x + 11, y + 26, 10, 4);
    r('#8c2f35', x + 10, y - 2, 12, 28);
    r('#b8434a', x + 11, y - 2, 10, 26);
    r('#d8dce6', x - 3, y - 8, 38, 2);
    r('#16181f', x - 2, y - 14, 4, 14);
    r('#16181f', x + 30, y - 14, 4, 14);
    r('#e2574f', x - 2, y - 9, 4, 4);
    r('#e2574f', x + 30, y - 9, 4, 4);
  },
  kettlebells(r, x, y) {
    for (const [dx, color] of [[0, '#d9694f'], [8, '#3f9c8f']] as const) {
      r('#16181f', x + dx + 1, y + 3, 6, 5);
      r('#5b6270', x + dx + 3, y + 5, 2, 2);
      r('#16181f', x + dx, y + 7, 8, 7);
      r(color, x + dx + 2, y + 9, 4, 2);
    }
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
  rug(r: Rect, x: number, y: number, color: string, trim: string, w: number) {
    r(mix(color, '#000000', 0.2), x, y, w, 48);
    r(trim, x + 3, y + 3, w - 6, 42);
    r(color, x + 5, y + 5, w - 10, 38);
    r(trim, x + 9, y + 9, w - 18, 1);
    r(trim, x + 9, y + 38, w - 18, 1);
  },
  picture(r: Rect, x: number, y: number) {
    r('#3a2218', x, y, 22, 17);
    r('#f0c9a0', x + 2, y + 2, 18, 13);
    r('#e2574f', x + 12, y + 4, 4, 4);
    r('#5a6fb5', x + 2, y + 9, 18, 6);
    r('#435699', x + 5, y + 7, 6, 8);
  },
  mat(r: Rect, x: number, y: number) {
    r('#2d7f86', x, y + 4, 64, 24);
    r('#3b9aa0', x + 1, y + 4, 62, 22);
    r('#63b8bb', x + 4, y + 7, 56, 1);
    r('#63b8bb', x + 4, y + 22, 56, 1);
  },
};
