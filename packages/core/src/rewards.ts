import { today, type Data } from './data';

// Coins buy things and get spent. XP only ever grows, and makes the level. Both come from what was earned, which is kept as a
// list: each entry has an id that says what it is for, so nothing counts twice, also when two devices collect it offline.
export interface Earning { id: string; coins: number; xp: number }

export const DAILY_GIFT = { coins: 25, xp: 0 }; // what other things earn is in earning.ts

const sum = (data: Data, what: 'coins' | 'xp') => data.earned.reduce((all, e) => all + e[what], 0);
export const coinsOf = (data: Data) => data.coins + sum(data, 'coins'); // data.coins is what there was at first, without what was spent
export const xpOf = (data: Data) => sum(data, 'xp');

export const earn = (data: Data, earning: Earning): Data =>
  (data.earned.some(e => e.id === earning.id) ? data : { ...data, earned: [...data.earned, earning] });

const GIFT = 'present-'; // a new name lets everyone open today's gift again; it was 'gift-' and 'daily-' before
// One each day. Not again on a day before the last one, such as after a flight to the west.
export const hasGift = (data: Data, day = today()) => !data.earned.some(e => e.id.startsWith(GIFT) && e.id >= GIFT + day);
export const openGift = (data: Data, day = today()): Data => (hasGift(data, day) ? earn(data, { id: GIFT + day, ...DAILY_GIFT }) : data);

export const cleanEarned = (earned: unknown): Earning[] => (Array.isArray(earned)
  ? earned.filter(e => typeof e?.id === 'string' && Number.isFinite(e.coins) && Number.isFinite(e.xp)) : []);

// Each level takes a little more than the one before.
const xpFor = (level: number) => 50 + 25 * (level - 1);
export interface Level { level: number; into: number; needed: number } // how far into the level, of what it takes
export function levelOf(xp: number): Level {
  let level = 1, into = xp;
  while (into >= xpFor(level)) into -= xpFor(level++);
  return { level, into, needed: xpFor(level) };
}

export const TITLES: { level: number; title: string }[] = [
  { level: 1, title: 'Newcomer' },
  { level: 2, title: 'Houseguest' },
  { level: 4, title: 'Homebody' },
  { level: 6, title: 'Early Bird' },
  { level: 9, title: 'Caretaker' },
  { level: 12, title: 'Lamplighter' },
  { level: 16, title: 'Cat’s Favorite' },
  { level: 20, title: 'Master of the House' },
  { level: 30, title: 'Legend of Homebase' },
];
export const titleAt = (level: number) => TITLES.filter(t => t.level <= level).at(-1)!.title;
