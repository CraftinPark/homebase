import { mix } from './light';
import type { Side } from './costumes';
import type { Sprite } from './sprites';

// What the hero looks like without a costume. Everything here is free.
export type HairId = 'tousled' | 'short' | 'buzz' | 'swept' | 'spiky' | 'curly' | 'afro' | 'mohawk' | 'bob' | 'long' | 'ponytail' | 'bun' | 'pigtails' | 'bald';
export interface Look { hair: HairId; hairColor: string; skin: string; top: string; pants: string }
export type LookPart = keyof Look;
export interface LookColor { id: string; name: string; colors: Record<string, string> } // for the letters in hero.ts

const skin = (id: string, name: string, s: string, b: string, m: string, e = '#241a20'): LookColor => ({ id, name, colors: { s, b, m, e } });
const dyed = (id: string, name: string, h: string, H: string): LookColor => ({ id, name, colors: { h, H } });
const CLOTHS = [
  ['charcoal', 'Charcoal', '#50535d', '#686c78', '#3c3f49'], ['black', 'Black', '#282933', '#3d3f4c', '#1c1c24'], ['white', 'White', '#eeebe6', '#ffffff', '#c4c0c4'],
  ['red', 'Red', '#d14b4b'], ['orange', 'Orange', '#e88a3c'], ['yellow', 'Yellow', '#efc34a'], ['green', 'Green', '#5fa35a'], ['teal', 'Teal', '#3f9c98'],
  ['sky', 'Sky blue', '#74b4e8'], ['denim', 'Denim', '#4a69a0'], ['navy', 'Navy', '#2f3d6b'], ['purple', 'Purple', '#8560bd'], ['pink', 'Pink', '#ec93b3'], ['khaki', 'Khaki', '#bd9f72'], ['brown', 'Brown', '#7c5238'],
].map(([id, name, color, light = mix(color, '#ffffff', 0.22), dark = mix(color, '#1c1630', 0.28)]) => ({ id, name, color, light, dark }));

export const LOOK_COLORS: Record<Exclude<LookPart, 'hair'>, LookColor[]> = {
  hairColor: [
    dyed('black', 'Black', '#29232c', '#4a404d'), dyed('espresso', 'Dark brown', '#4b3027', '#6f4b3b'), dyed('chestnut', 'Brown', '#7a4a2e', '#a26c45'), dyed('auburn', 'Auburn', '#943d29', '#c0613f'),
    dyed('ginger', 'Ginger', '#d3712f', '#f09c58'), dyed('blonde', 'Blonde', '#e2b75c', '#f8dc94'), dyed('gray', 'Gray', '#85838f', '#aaa8b4'), dyed('silver', 'Silver', '#d3d1dc', '#f5f4fa'),
    dyed('pink', 'Pink', '#e97fab', '#ffb0cd'), dyed('purple', 'Purple', '#8a5fc6', '#b08be4'), dyed('blue', 'Blue', '#4579cf', '#77a7f0'), dyed('green', 'Green', '#469b68', '#77c793'),
  ],
  skin: [
    skin('porcelain', 'Porcelain', '#fde8da', '#f7b9b0', '#cf8178'), skin('light', 'Light', '#f8d6b8', '#f0a898', '#c77f70'), skin('beige', 'Beige', '#ecc19a', '#e39a80', '#b86f5b'),
    skin('tan', 'Tan', '#d9a273', '#cc7f60', '#a05c47'), skin('bronze', 'Bronze', '#b97d50', '#a8603f', '#80432f'), skin('brown', 'Brown', '#9a6442', '#b05e44', '#5c2c20', '#170d10'), skin('deep', 'Deep brown', '#7b4d35', '#964e39', '#411b17', '#0f070a'),
  ],
  top: CLOTHS.map(({ id, name, color, light, dark }) => ({ id, name, colors: { k: color, K: light, d: dark } })),
  pants: CLOTHS.map(({ id, name, color, dark }) => ({ id, name, colors: { p: color, q: dark } })),
};
export const DEFAULT_LOOK: Look = { hair: 'tousled', hairColor: 'black', skin: 'light', top: 'charcoal', pants: 'black' };
const colorOf = (part: Exclude<LookPart, 'hair'>, id: string) => LOOK_COLORS[part].find(c => c.id === id);

// Always whole and in the same order, so that syncing sees no change where there is none.
export function cleanLook(look?: Partial<Look>): Look {
  const known = { ...DEFAULT_LOOK };
  if (look?.hair && Object.hasOwn(HAIR, look.hair)) known.hair = look.hair;
  for (const part of ['hairColor', 'skin', 'top', 'pants'] as const) if (look?.[part] && colorOf(part, look[part])) known[part] = look[part];
  return known;
}

export const lookColors = (look: Look): Record<string, string> =>
  Object.assign({}, ...(['hairColor', 'skin', 'top', 'pants'] as const).map(part => colorOf(part, look[part])?.colors));

// The head without hair, 12 wide and 10 high.
export const FACES: Record<Side, Sprite> = {
  down: ['............', '...ssssss...', '..ssssssss..', '.ssssssssss.', '.ssssssssss.', '.ssssssssss.', '.ssessssess.', '.ssessssess.', '.sbssssssbs.', '..sssmmsss..'],
  up: ['............', '...ssssss...', '..ssssssss..', '.ssssssssss.', '.ssssssssss.', '.ssssssssss.', '.ssssssssss.', '.ssssssssss.', '..ssssssss..', '....ssss....'],
  right: ['............', '...ssssss...', '..ssssssss..', '.ssssssssss.', '.ssssssssss.', '.sssssssssss', '.ssssbsssess', '.ssssbsssess', '.sssssssbsss', '..sssssssss.'],
};

interface Lock { rows: Sprite; x: number; y: number } // from the top left of the head
interface Hair { over: Lock; behind?: Lock } // behind the head and the body
const at = (x: number, y: number, ...rows: string[]): Lock => ({ rows, x, y });
const CAP = ['...hhhhhh...', '..hhHHhhhh..', '.hhHhhhhhhh.', '.hhhhhhhhhh.'];
const CAP_BACK = [...CAP, '.hhhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '..hhhhhhhh..'];
const FULL = ['...hhhhhh...', '.hhhhhhhhhh.', 'hhhHHHhhhhhh', 'hhHhhhhhhhhh', 'hhhhhhhhhhhh'];

// Hair is h, its shine H, and a hair tie t.
export const HAIR: Record<HairId, { name: string } & Record<Side, Hair>> = {
  tousled: {
    name: 'Tousled',
    down: { over: at(0, 0, '...hh.hhhh..', '.hhhhhhhhhh.', 'hhhHHhhHhhhh', 'hhHhhhhhhHhh', 'hhhhh.hhhhhh', 'hhh..h...hhh', 'hh........hh', 'hh........h.', '.h........hh', '.hh......hh.') },
    up: { over: at(0, 0, '...hh.hhhh..', '.hhhhhhhhhh.', 'hhhHHhhHhhhh', 'hhHhhhhhhHhh', 'hhhhhhhhhhhh', 'hhhhHhhhhhhh', 'hhhhhhhhHhhh', 'hhhhhhhhhhh.', '.hhhhhhhhhhh', '.hh.hhhh.hh.') },
    right: { over: at(0, 0, '..hh.hhhh...', '.hhhhhhhhhh.', 'hhhhHHhhhhhh', 'hhhHhhhhhhhh', 'hhhhhhhhh.hh', 'hhhhhhhh.h..', 'hhhhhhh.....', '.hhhhhh.....', 'hhhhhh......', '.hhhhh......') },
  },
  short: {
    name: 'Short',
    down: { over: at(0, 0, ...CAP, '.hhhhh.hhhh.', '.hh......hh.', '.h........h.') },
    up: { over: at(0, 0, ...CAP_BACK) },
    right: { over: at(0, 0, ...CAP, '.hhhhhhhhhh.', '.hhhhhh...h.', '.hhhh.......', '.hhh........', '..h.........') },
  },
  buzz: {
    name: 'Buzz cut',
    down: { over: at(0, 1, '...hhhhhh...', '..hhhhhhhh..', '.hhhhhhhhhh.', '.h........h.') },
    up: { over: at(0, 1, '...hhhhhh...', '..hhhhhhhh..', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '..hhhhhhhh..') },
    right: { over: at(0, 1, '...hhhhhh...', '..hhhhhhhh..', '.hhhhhhhhhh.', '.hhhhhhh....', '.hhhhhh.....', '.hhhh.......', '..hh........') },
  },
  swept: {
    name: 'Swept',
    down: { over: at(0, -1, '....hhhhhh..', '..hhHHHHhhh.', '.hhHHhhhhhhh', '.hHhhhhhhhhh', '.hhhhhhhhhhh', '.hh.hhhhhhh.', '.h.....hhhh.', '.h........h.') },
    up: { over: at(0, -1, '..hhhhhh....', '.hhhHHHHhh..', 'hhhhhhhHHhh.', 'hhhhhhhhhHh.', 'hhhhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '..hhhhhhhh..') },
    right: { over: at(0, -1, '.....hhhhh..', '..hhhHHHhhh.', '.hhHHHhhhhhh', '.hHhhhhhhhhh', '.hhhhhhhhhhh', '.hhhhhhhhhh.', '.hhhhhh.....', '.hhhh.......', '.hhh........', '..h.........') },
  },
  spiky: {
    name: 'Spiky',
    down: { over: at(-1, -3, '......h.......', '...h.hh..hh...', '...hhhhh.hh.h.', '.h.hhHhhhhhhh.', '.hhhHHhhHhhh..', '..hhHhhhhHhhhh', '.hhhhhhhhhhhh.', 'hhhhhh.hhhhhh.', '..hh.h..h.hhh.', '..h........h..') },
    up: { over: at(-1, -3, '.......h......', '...hh..hh.h...', '.h.hh.hhhhh...', '.hhhhhhhHhh.h.', '..hhhHhhHHhhh.', 'hhhhHhhhhHhh..', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhhh', '..hhhhhhhhhh..', '..hhhhhhhhhh..', '..hhhhhhhhhhh.', '...hh.hh.hh...') },
    right: { over: at(-1, -3, '.....h........', '..h..hh..hh...', '..hh.hhh.hh...', '...hhhHhhhhhh.', 'hhhhhHHhhhhh..', '.hhhHhhhhhhhhh', '..hhhhhhhhhhh.', 'hhhhhhhhh.hhh.', '.hhhhhhh...h..', '..hhhh........', '.hhhh.........', '...h..........') },
  },
  curly: {
    name: 'Curly',
    down: { over: at(-1, -2, '....hh.hhh....', '..hhhhhhhhhh..', '.hhHhhHHhhhhh.', '.hhhhhhhhhhhh.', 'hhhhhhhhhhhhhh', 'hhhhhhhhhhhhhh', '.hhhhh.hhhhhh.', 'hhhh.h..h.hhhh', 'hhh........hhh', '.hh........hh.', '.hh........hh.') },
    up: { over: at(-1, -2, '....hhh.hh....', '..hhhhhhhhhh..', '.hhHhhHHhhhhh.', '.hhhhhhhhhhhh.', 'hhhhhhhhhhhhhh', 'hhhhhhhhhhhhhh', '.hhhhhhhhhhhh.', 'hhhhhhhhhhhhhh', 'hhhhhhhhhhhhhh', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', '...hh.hhh.h...') },
    right: { over: at(-1, -2, '....hh.hhh....', '..hhhhhhhhhh..', '.hhHhhHHhhhhh.', '.hhhhhhhhhhhh.', 'hhhhhhhhhhhhhh', 'hhhhhhhhhhhhh.', '.hhhhhhhhh.hh.', 'hhhhhhhhh.....', 'hhhhhhhh......', '.hhhhhh.......', '.hhhhhh.......', '...hh.........') },
  },
  afro: {
    name: 'Afro',
    down: { over: at(-2, -4, '.....hhhhhh.....', '...hhhhhhhhhh...', '..hhhHHHhhhhhh..', '.hhhHHhhhhhhhhh.', '.hhHHhhhhhhhhhh.', 'hhhHhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhh......hhhhh', '.hhh........hhh.', '.hhh........hhh.', '..hh........hh..') },
    up: { over: at(-2, -4, '.....hhhhhh.....', '...hhhhhhhhhh...', '..hhhHHHhhhhhh..', '.hhhHHhhhhhhhhh.', '.hhHHhhhhhhhhhh.', 'hhhHhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhhhh', '.hhhhhhhhhhhhhh.', '.hhhhhhhhhhhhhh.', '..hhhhhhhhhhhh..', '....hhhhhhhh....') },
    right: { over: at(-2, -4, '.....hhhhhh.....', '...hhhhhhhhhh...', '..hhhHHHhhhhhh..', '.hhhHHhhhhhhhhh.', '.hhHHhhhhhhhhhh.', 'hhhHhhhhhhhhhhh.', 'hhhhhhhhhhhhhhh.', 'hhhhhhhhhhhhhhh.', 'hhhhhhhhhhhhhh..', 'hhhhhhhhhh......', '.hhhhhhhh.......', '.hhhhhhhh.......', '..hhhhhh........', '....hh..........') },
  },
  mohawk: {
    name: 'Mohawk',
    down: { over: at(0, -4, '.....hh.....', '....hHhh....', '....hHhh....', '....hHhh....', '....hHhh....', '....hhhh....', '....hhhh....', '....hhhh....', '.....hh.....') },
    up: { over: at(0, -4, '.....hh.....', '....hHhh....', '....hHhh....', '....hHhh....', '....hHhh....', '....hHhh....', '....hhhh....', '....hhhh....', '....hhhh....', '....hhhh....', '....hhhh....', '....hhhh....', '.....hh.....') },
    right: { over: at(-1, -4, '.....h..hh....', '...h.hh.hhhh..', '..hh.hhhhhhhh.', '..hhhhHHHhhhh.', '.hhhhHHhhhhhh.', '.hhhHhhhhhhhh.', 'hhhhhhhhh.hhh.', '.hhhh......h..', 'hhhh..........', '.hh...........', '.hh...........') },
  },
  bob: {
    name: 'Bob',
    down: { over: at(0, 0, ...FULL, 'hhhhhhhhhhhh', 'hh........hh', 'hh........hh', 'hh........hh', 'hhh......hhh') },
    up: { over: at(0, 0, ...FULL, 'hhhhhhhhhhhh', 'hhhhhhhhhhhh', 'hhhhhhhhhhhh', 'hhhhhhhhhhhh', 'hhhhhhhhhhhh') },
    right: { over: at(0, 0, ...FULL, 'hhhhhhhhhhhh', 'hhhhhhh.....', 'hhhhhhh.....', 'hhhhhhh.....', 'hhhhhhhh....') },
  },
  long: {
    name: 'Long',
    down: {
      over: at(0, 0, '...hhhhhh...', '.hhhhhhhhhh.', 'hhhHhhhhHhhh', 'hhHhhhhhhHhh', 'hhhhh..hhhhh', 'hhh......hhh', 'hh........hh', 'hh........hh', 'hh........hh', 'hh........hh', 'hh........hh', 'hh........hh', '.h........h.'),
      behind: at(-1, 8, '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', 'hhhhhhhhhhhhhh', 'hhhhhhhhhhhhhh', 'hhhhhhhhhhhhhh', '.hhhhhhhhhhhh.'),
    },
    up: { over: at(-1, 0, '....hhhhhh....', '..hhhhhhhhhh..', '.hhhHHHhhhhhh.', '.hhHhhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhHhhhhHhh.', 'hhhhhHhhhhHhhh', 'hhhhHhhhhHhhhh', 'hhhhhhhhhhhhhh', '.hhh.hhhhh.hh.') },
    right: { over: at(-1, 0, '....hhhhhh....', '..hhhhhhhhhh..', '.hhhHHHhhhhhh.', '.hhHhhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhh..hh.', '.hhhhhhh......', '.hhhhhhh......', '.hhhhhhh......', '.hhhhhhh......', 'hhhhhhh.......', 'hhhHhhh.......', 'hhhhhh........', '.hhhh.........') },
  },
  ponytail: {
    name: 'Ponytail',
    down: { over: at(0, 0, ...CAP, '.hhhhhh.hhh.', '.hhh.....hh.', '.h........h.', '.h........h.'), behind: at(9, -2, '.hhh.', 'thHhh', 'tthhh', '..hhh', '..hhh', '..hhh', '..hh.', '.hh..', '.h...') },
    up: { over: at(0, 0, ...CAP, '.hhhtttthhh.', '.hhhhHhhhhh.', '.hhhhHhhhhh.', '.hhhhHhhhhh.', '..hhhHhhhh..', '....hhhh....', '....hhhh....', '....hhh.....', '.....h......') },
    right: { over: at(-3, 0, '......hhhhhh...', '.hhh.hhHHhhhh..', 'hhHhthHhhhhhhh.', 'hHhhthhhhhhhhh.', 'hhhhhhhhhhhhhh.', 'hhh.hhhhhh...h.', 'hhh.hhhh.......', 'hhh.hhh........', '.hh............', '.hhh...........', '..h............') },
  },
  bun: {
    name: 'Bun',
    down: { over: at(0, -5, '....hhhh....', '...hHHhhh...', '...hHhhhh...', '...hhhhhh...', '....tttt....', ...CAP, '.hhhh..hhhh.', '.hh......hh.', '.h........h.') },
    up: { over: at(0, -5, '....hhhh....', '...hHHhhh...', '...hHhhhh...', '...hhhhhh...', '....tttt....', ...CAP_BACK) },
    right: { over: at(0, -5, '..hhhh......', '.hHHhhh.....', '.hHhhhh.....', '.hhhhhh.....', '..tttt......', ...CAP, '.hhhhhhhhhh.', '.hhhhhh...h.', '.hhhh.......', '.hhh........', '..h.........') },
  },
  pigtails: {
    name: 'Pigtails',
    down: { over: at(0, 0, ...CAP, '.hhhh..hhhh.', '.hh......hh.', '.h........h.'), behind: at(-3, 3, '..ht..........th..', '.hht..........thh.', 'hhHh..........hHhh', 'hhHh..........hHhh', 'hhhh..........hhhh', 'hhh............hhh', '.hh............hh.', '.h..............h.') },
    up: { over: at(-3, 0, ...CAP.slice(0, 3).map(row => `...${row}...`), '..hthhhhhhhhhhth..', '.hhthhhhhhhhhhthh.', 'hhHhhhhhhhhhhhhHhh', 'hhHhhhhhhhhhhhhHhh', 'hhhhhhhhhhhhhhhhhh', 'hhh..hhhhhhhh..hhh', '.hh............hh.', '.h..............h.') },
    right: { over: at(0, 0, ...CAP, '.hhhhhhhhhh.', '.hhtthh...h.', '.hhtt.......', '.hhHhh......', '.hHhhh......', '.hHhhh......', '.hhhhh......', '..hhh.......', '..hh........') },
  },
  bald: { name: 'Bald', down: { over: at(0, 0) }, up: { over: at(0, 0) }, right: { over: at(0, 0) } },
};
