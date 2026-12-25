import { COLS, DIR_NAMES, DIRS, ROWS, WALL_ROWS } from '../world';
import { catShadow, paintCat } from './catArt';
import { PERCHES, type Pet, type Around, type Behavior, type Perch, type PetKind, type Tile } from './pet';

// `watch` is seen from behind, with the tail hanging down.
export type CatPose = 'sit' | 'wash' | 'sleep' | 'loaf' | 'watch' | 'stretch' | 'crouch';
type Cat = Pet<CatPose>;
type Doing = Behavior<CatPose>;

const STROLL = 400, TROT = 230, DASH = 105; // milliseconds for each tile
const SUN_SPOTS: Tile[] = [[6, 5], [5, 6], [6, 6]]; // where the light from the window falls
const LAMP_SPOTS: Tile[] = [[13, 7], [13, 8], [14, 8]];
const MUSIC_SPOTS: Tile[] = [[12, 9], [12, 10], [11, 9]];
const MAT_SPOTS: Tile[] = [[6, 7], [8, 7], [9, 6]];

const between = (cat: Cat, from: number, to: number) => from + cat.random() * (to - from);
const pick = <T>(cat: Cat, list: readonly T[]) => list[Math.floor(cat.random() * list.length)];

function somewhere(cat: Cat, far: number): Tile {
  for (let i = 0; i < 30; i++) {
    const col = Math.floor(cat.random() * COLS), row = WALL_ROWS + Math.floor(cat.random() * (ROWS - WALL_ROWS));
    const away = Math.abs(col - cat.tile[0]) + Math.abs(row - cat.tile[1]);
    if (cat.isFree(col, row) && away > 1 && away <= far) return [col, row];
  }
  return cat.tile;
}

// Sits and looks around, mostly at you when you are near.
function* sit(cat: Cat, looks: number): Doing {
  for (let i = 0; i < looks; i++) {
    const look = cat.heroDistance() < 4 && cat.random() < 0.6 ? 'hero' : pick(cat, ['down', 'left', 'right', 'down'] as const);
    yield { pose: 'sit', dir: 'down', look, ms: between(cat, 1200, 3500) };
  }
}

function* wander(cat: Cat): Doing {
  for (let i = cat.random() < 0.5 ? 1 : 2; i > 0; i--) {
    yield { walk: somewhere(cat, 8), stepMs: STROLL };
    yield* sit(cat, 2);
  }
}

function* wash(cat: Cat): Doing {
  yield* sit(cat, 1);
  yield { pose: 'wash', dir: 'down', ms: between(cat, 4000, 8000) };
  yield* sit(cat, 1);
}

function* jumpTo(cat: Cat, perch: Perch): Generator<{ walk: Tile; stepMs: number } | { jump: Perch } | { pose: CatPose; ms: number; dir: 'up' | 'left' }, boolean, boolean> {
  const from = perch.from.find(([c, r]) => cat.isFree(c, r));
  if (!from || !(yield { walk: from, stepMs: STROLL })) return false;
  yield { pose: 'crouch', ms: 450, dir: perch === PERCHES.bed ? 'left' : 'up' };
  yield { jump: perch };
  return true;
}

function* sleep(cat: Cat): Doing {
  yield { pose: 'loaf', dir: 'down', ms: between(cat, 2000, 5000) };
  yield { pose: 'sleep', dir: pick(cat, ['left', 'right'] as const), ms: between(cat, 25_000, 60_000) };
  yield { pose: 'loaf', dir: 'down', ms: 1500 };
  yield { pose: 'stretch', dir: pick(cat, ['left', 'right'] as const), ms: 1600 };
}

// In the sun, near a lamp in the evening, by the music, or on the bed.
function* nap(cat: Cat): Doing {
  const { sunny, dark, lamp, music } = cat.around;
  const spots = [sunny && SUN_SPOTS, dark > 0.5 && lamp && LAMP_SPOTS, music && MUSIC_SPOTS, PERCHES.bed, MAT_SPOTS].filter(s => s !== false);
  // The first ones are the best.
  const spot = cat.random() < 0.55 ? spots[0] : pick(cat, spots);
  if ('from' in spot) {
    if (!(yield* jumpTo(cat, spot))) return;
    yield* sleep(cat);
    yield { jump: 'down' };
  } else {
    if (!(yield { walk: pick(cat, spot), stepMs: STROLL })) return;
    yield* sleep(cat);
  }
}

function* lookOutside(cat: Cat): Doing {
  if (!(yield* jumpTo(cat, PERCHES.sill))) return;
  for (let left = between(cat, 12_000, 30_000); left > 0;) {
    const ms = between(cat, 2000, 5000);
    yield { pose: 'watch', dir: 'up', look: pick(cat, ['up', 'up', 'left', 'right'] as const), ms };
    left -= ms;
  }
  yield { jump: 'down' };
}

// Looks down on everyone from the bookcase.
function* climb(cat: Cat): Doing {
  if (!(yield* jumpTo(cat, PERCHES.shelf))) return;
  yield* sit(cat, 2);
  yield { pose: 'loaf', dir: 'down', ms: between(cat, 8000, 20_000) };
  yield* sit(cat, 1);
  yield { jump: 'down' };
}

// Comes to you, sits down next to you and looks up. Follows if you walk away.
function* visit(cat: Cat): Doing {
  for (let i = 0; i < 3; i++) {
    const { col, row } = cat.around.hero;
    const next = DIR_NAMES.map((d): Tile => [col + DIRS[d][0], row + DIRS[d][1]]).filter(([c, r]) => cat.isFree(c, r));
    if (!next.length) return;
    const away = ([c, r]: Tile) => Math.abs(c - cat.tile[0]) + Math.abs(r - cat.tile[1]);
    if (!(yield { walk: next.reduce((a, b) => (away(b) < away(a) ? b : a)), stepMs: TROT })) return;
    yield { pose: 'sit', dir: 'down', look: 'hero', ms: between(cat, 5000, 10_000), until: () => cat.heroDistance() > 2 };
    if (cat.heroDistance() <= 2) return;
  }
}

function* zoom(cat: Cat): Doing {
  yield { pose: 'crouch', dir: pick(cat, ['left', 'right'] as const), ms: 1400 };
  for (let i = 0; i < 3; i++) yield { walk: somewhere(cat, 14), stepMs: DASH };
  yield* sit(cat, 2);
}

// How much it feels like each of them.
const WISHES: Record<string, { do: (cat: Cat) => Doing; wish: (around: Around) => number }> = {
  wander: { do: wander, wish: () => 3 },
  sit: { do: cat => sit(cat, 3), wish: () => 1.5 },
  wash: { do: wash, wish: () => 2 },
  nap: { do: nap, wish: ({ dark, music }) => 1.5 + dark * 1.5 + (music ? 0.5 : 0) },
  window: { do: lookOutside, wish: ({ dark }) => 1.8 - dark },
  climb: { do: climb, wish: () => 0.8 },
  visit: { do: visit, wish: ({ hero }) => (hero.moving ? 0.5 : 2.2) },
  zoom: { do: zoom, wish: ({ dark }) => 0.4 + dark * 0.4 },
};
export const CAT_BEHAVIORS = Object.keys(WISHES);

export const CAT: PetKind<CatPose> = {
  start: [9, 6],
  asleep: { perch: PERCHES.bed, pose: 'sleep' },
  asideMs: 130,
  paint: paintCat,
  shadow: catShadow,
  next(cat, before) {
    const wishes = Object.entries(WISHES).filter(([name]) => name !== before).map(([name, { wish }]) => ({ name, wish: wish(cat.around) }));
    let left = cat.random() * wishes.reduce((sum, w) => sum + w.wish, 0);
    const { name } = wishes.find(w => (left -= w.wish) < 0) ?? wishes[0];
    return { name, behavior: WISHES[name].do(cat) };
  },
};
