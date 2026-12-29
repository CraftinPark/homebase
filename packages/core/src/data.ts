import { BOOK_ICONS, type BookIconId } from './bookIcons';
import { LIGHTS, type LightName } from './pages';
import { CLOCKS } from './room/clocks';
import { COSTUMES, type CostumeId } from './room/costumes';
import { DEFAULT_LOOK, cleanLook, type Look, type LookPart } from './room/look';
import { FLOOR_PAINT, WALL_PAINT, type RoomStyle } from './room/decoration';
import { MAT_PAINT } from './room/mats';
import { VIEW_PAINT } from './room/scenery';
import { SUITES } from './room/suites';
import { NO_REST, cleanRest, type Rest } from './rest';
import { cleanEarned, type Earning } from './rewards';
import { cleanRoutines, type Step } from './routines';
import { cleanBible, cleanPrayers, type BibleReading, type Prayer } from './faith';

export type BookStatus = 'reading' | 'want' | 'read';
export type WeightUnit = 'kg' | 'lb';

export interface Chapter { id: string; title: string; done: boolean; notes: string }

export interface Book {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  finished: string; // YYYY-MM-DD, or empty
  rating: number; // 1 to 5, or 0 for none
  chapters: Chapter[];
  notes: string;
  icon?: BookIconId; // picked by hand; without it, the title decides
}
export interface Weight { date: string; kg: number }
export interface Goal { id: string; name: string; target: number; unit: string; current: number }

export interface Nutrition { kcal: number; protein: number; carbs: number; fat: number } // macros in grams
export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack';
// The numbers are for all servings together; without `servings` it is one. Foods from before there were meals have none.
export interface Food extends Nutrition { id: string; date: string; name: string; servings?: number; meal?: Meal }

export interface Routine { id: string; name: string; steps: Step[] }
export interface TodoStep { id: string; title: string; done: boolean }
export interface Todo {
  id: string;
  title: string;
  notes: string;
  steps: TodoStep[];
  finished: string; // when, as an ISO date with or without the time, or empty
}

// Whether each light was left on or off. The others follow the time of day.
export type ChosenLights = Partial<Record<LightName, boolean>>;

export interface Data {
  books: Book[];
  weights: Weight[]; // by date, oldest first
  weightGoal: number | null; // in kg
  unit: WeightUnit;
  goals: Goal[];
  foods: Food[]; // in the order they were added
  dietTarget: Nutrition | null; // for each day
  routines: Routine[];
  todos: Todo[]; // in the order they were added
  bible: BibleReading[]; // one for each book that was begun
  prayers: Prayer[]; // in the order they were added
  coins: number; // without what was earned: rewards.ts has the sum
  earned: Earning[];
  owned: string[]; // what was bought in the shop, as kind:id
  room: RoomStyle;
  lights: ChosenLights;
  look: Look; // of the hero, without a costume
  rest: Rest;
}

export const TEST_COINS = 1000; // to start with, until there are more ways to earn coins

export const emptyData = (): Data => ({
  books: [], weights: [], weightGoal: null, unit: 'kg', goals: [], foods: [], dietTarget: null, routines: [], todos: [], bible: [], prayers: [],
  coins: TEST_COINS, earned: [], owned: [], room: { wall: 'lavender', floor: 'oak', outside: 'rural', clock: 'digital', mat: 'classic', bed: 'classic', books: 'classic', board: 'classic', desk: 'classic', fridge: 'classic', music: 'classic', costume: 'sweater' }, lights: {}, look: DEFAULT_LOOK, rest: NO_REST,
});

// Always in the same order, so that syncing sees no change where there is none.
const cleanLights = (lights: ChosenLights): ChosenLights =>
  Object.fromEntries(Object.keys(LIGHTS).map(name => [name, lights?.[name as LightName]]).filter(([, on]) => typeof on === 'boolean'));

export const setLight = (data: Data, name: LightName, on: boolean): Data =>
  ({ ...data, lights: cleanLights({ ...data.lights, [name]: on }) });

// Whether a costume covers a part of the look.
export const hidesLook = (costume: CostumeId, part: LookPart) =>
  costume !== 'sweater' && (part === 'top' || part === 'pants' || (part === 'hair' && !!COSTUMES[costume].hood));

// Changes how the hero looks, and takes off a costume that would hide it.
export const setLook = (data: Data, part: LookPart, id: string): Data => ({
  ...data, look: cleanLook({ ...data.look, [part]: id }), room: hidesLook(data.room.costume, part) ? { ...data.room, costume: 'sweater' } : data.room,
});

// Fills in what data saved by an older version doesn't have yet.
export function upgrade(saved: Partial<Data>): Data {
  const data = { ...emptyData(), ...saved };
  const books = data.books.map(b => ({
    ...b, icon: b.icon && b.icon in BOOK_ICONS ? b.icon : undefined, notes: b.notes ?? '', chapters: (b.chapters ?? []).map(c => ({ ...c, notes: c.notes ?? '' })),
  }));
  const room = { ...emptyData().room };
  if (data.room.wall in WALL_PAINT) room.wall = data.room.wall;
  if (data.room.floor in FLOOR_PAINT) room.floor = data.room.floor;
  if (data.room.outside in VIEW_PAINT) room.outside = data.room.outside;
  if (data.room.clock in CLOCKS) room.clock = data.room.clock;
  if (data.room.mat in MAT_PAINT) room.mat = data.room.mat;
  for (const part of ['bed', 'books', 'board', 'desk', 'fridge', 'music'] as const) if (data.room[part] in SUITES) room[part] = data.room[part];
  if (data.room.costume in COSTUMES) room.costume = data.room.costume;
  return { ...data, books, room, lights: cleanLights(data.lights), look: cleanLook(data.look), rest: cleanRest(data.rest), earned: cleanEarned(data.earned), routines: cleanRoutines(data.routines), bible: cleanBible(data.bible), prayers: cleanPrayers(data.prayers) };
}

export function parseBackup(text: string): Data {
  const d = JSON.parse(text);
  if (!['books', 'weights', 'goals'].every(k => Array.isArray(d?.[k]))) throw new Error('Not a Homebase backup');
  return upgrade(d);
}

// Starts with the time, and never the same time twice, because syncing sorts by it: a pasted list keeps its order.
let lastId = 0;
export function newId(): string {
  lastId = Math.max(Date.now(), lastId + 1);
  return lastId.toString(36) + Math.random().toString(36).slice(2, 8);
}

// The local date as YYYY-MM-DD.
export function today(date = new Date()): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}
