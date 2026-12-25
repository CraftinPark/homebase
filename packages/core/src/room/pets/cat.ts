import { COLS, DIRS, DIR_NAMES, ROWS, WALL_ROWS, type Dir } from '../world';
import { catShadow, paintCat } from './catArt';
import type { Event } from './mind/feelings';
import type { Term } from './mind/terms';
import type { Variable } from './mind/variables';
import type { Action, Behavior, Pet, PetKind, Tile } from './pet';
import { BOWLS, PLACES, PLACE_NAMES, placeOf, type Place, type PlaceName } from './places';

// `watch` is seen from behind, with the tail hanging down.
export type CatPose = 'sit' | 'wash' | 'sleep' | 'loaf' | 'watch' | 'stretch' | 'crouch' | 'eat';
type Cat = Pet<CatPose>;
type Doing = Behavior<CatPose>;
type Part = Generator<Action<CatPose>, boolean, boolean>; // returns whether it worked out

const between = (cat: Cat, from: number, to: number) => from + cat.random() * (to - from);
const pick = <T>(cat: Cat, list: readonly T[]) => list[Math.floor(cat.random() * list.length)];
const side = (cat: Cat): Dir => pick(cat, ['left', 'right'] as const);

// How fast it walks, in milliseconds for each tile, and how long it stays at things.
const pace = ({ mind: { read } }: Cat) => 430 - 130 * read('excitement') - 90 * read('impatience') + 110 * read('fatigue') + 60 * read('daydream') - 50 * read('anxiety');
const patience = ({ mind: { read } }: Cat) => Math.max(0.35, 0.6 + 0.7 * read('patient') + 0.4 * read('daydream') + 0.3 * read('contentment') - 0.5 * read('boredom') - 0.3 * read('impatience'));

// A tile to stroll to. Some cats keep near what they know, and others go far.
function somewhere(cat: Cat, far: number): Tile {
  const { read, bondWith } = cat.mind;
  let best = cat.tile, most = -Infinity;
  for (let i = 0; i < 12; i++) {
    const col = Math.floor(cat.random() * COLS), row = WALL_ROWS + Math.floor(cat.random() * (ROWS - WALL_ROWS));
    const away = Math.abs(col - cat.tile[0]) + Math.abs(row - cat.tile[1]);
    if (!cat.isFree(col, row) || away < 2 || away > far) continue;
    const known = PLACE_NAMES.reduce((sum, name) => {
      const place = placeOf(name), [c, r] = (place.perch?.from ?? place.tiles)[0];
      return sum + bondWith(name) / (1 + Math.abs(c - col) + Math.abs(r - row));
    }, 0);
    const { hero } = cat.around, toHero = 1 / (1 + Math.hypot(hero.col - col, hero.row - row));
    const score = known * (2 * read('habitual') + read('anxiety') - read('restless')) + away * 0.06 * (read('restless') - read('lazy'))
      + toHero * (read('affection') - read('irritation') - read('suspicion')) + cat.random() * 0.6;
    if (score > most) [best, most] = [[col, row], score];
  }
  return best;
}

// Sits and looks around, at you more often if it cares.
function* sit(cat: Cat, looks: number): Doing {
  const cares = 0.15 + 0.5 * cat.mind.read('affection') + 0.3 * cat.mind.read('suspicion') + 0.2 * cat.mind.read('hunger');
  for (let i = 0; i < looks; i++) {
    const look = cat.heroDistance() < 5 && cat.random() < cares ? 'hero' : pick(cat, ['down', 'left', 'right', 'down'] as const);
    yield { pose: 'sit', dir: 'down', look, ms: between(cat, 1200, 3500) * patience(cat) };
  }
}

function* down(cat: Cat): Doing {
  if (cat.perch) yield { jump: 'down' };
}

// Goes to a place, and up on it.
function* goTo(cat: Cat, place: Place): Part {
  if (place.perch && cat.perch === place.perch) return true;
  yield* down(cat);
  const spots = (place.perch?.from ?? place.tiles).filter(([c, r]) => cat.isFree(c, r));
  if (!spots.length || !(yield { walk: place.perch ? spots[0] : pick(cat, spots), stepMs: pace(cat) })) return false;
  if (!place.perch) return true;
  yield { pose: 'crouch', ms: 450, dir: place === PLACES.bed ? 'left' : 'up' };
  yield { jump: place.perch };
  return true;
}

function* wander(cat: Cat): Part {
  yield* down(cat);
  const { read } = cat.mind;
  for (let i = 1 + Math.floor(cat.random() * (1 + 3 * read('restless'))); i > 0; i--) {
    if (!(yield { walk: somewhere(cat, 5 + 9 * read('restless')), stepMs: pace(cat) })) return false;
    yield* sit(cat, cat.random() < 0.7 ? 1 : 2);
  }
  return true;
}

function* look(cat: Cat): Part {
  yield* sit(cat, 2 + Math.floor(cat.random() * 3));
  return true;
}

function* wash(cat: Cat): Part {
  yield* sit(cat, 1);
  const ms = between(cat, 4000, 9000) * (0.7 + 0.6 * cat.mind.read('tidy'));
  yield { pose: 'wash', dir: 'down', ms };
  cat.mind.relieve('itch', ms / 11_000);
  yield* sit(cat, 1);
  return true;
}

function* rest(cat: Cat, place: Place): Part {
  if (!(yield* goTo(cat, place))) return false;
  for (let i = 1 + Math.floor(cat.random() * 3); i > 0; i--) {
    yield { pose: 'loaf', dir: 'down', ms: between(cat, 6000, 20_000) * patience(cat), until: () => cat.mind.read('anxiety') > 0.75 };
    if (cat.random() < 0.5) yield* sit(cat, 1);
  }
  return true;
}

// Until it has slept enough, or something wakes it.
function* sleep(cat: Cat, place: Place): Part {
  if (!(yield* goTo(cat, place))) return false;
  const { read } = cat.mind;
  yield { pose: 'loaf', dir: 'down', ms: between(cat, 2000, 6000) };
  const enough = 0.05 + 0.25 * cat.random() * (1 - read('lazy'));
  yield {
    pose: 'sleep', dir: side(cat), ms: 600_000,
    until: () => read('fatigue') < enough || read('hunger') > 0.97 || read('thirst') > 0.97 || read('anxiety') > 0.7 + 0.25 * read('fatigue'),
  };
  yield { pose: 'loaf', dir: 'down', ms: 1500 };
  if (cat.random() < 0.8) yield { pose: 'stretch', dir: side(cat), ms: 1600 };
  return true;
}

function* lookOutside(cat: Cat, place: Place): Part {
  if (!(yield* goTo(cat, place))) return false;
  for (let left = between(cat, 12_000, 40_000) * patience(cat); left > 0;) {
    const ms = between(cat, 2000, 5000);
    yield { pose: 'watch', dir: 'up', look: pick(cat, ['up', 'up', 'left', 'right'] as const), ms };
    left -= ms;
  }
  return true;
}

function* eatOrDrink(cat: Cat, need: 'hunger' | 'thirst'): Part {
  yield* down(cat);
  const { read } = cat.mind;
  if (!(yield { walk: need === 'hunger' ? BOWLS.food : BOWLS.water, stepMs: pace(cat) })) return false;
  // It stops now and then, and a careful cat looks up more.
  for (const enough = 0.3 * cat.random() * (1 - read('greedy')); read(need) > enough;) {
    const ms = between(cat, 2500, 6000);
    yield { pose: 'eat', dir: 'left', ms };
    cat.mind.relieve(need, ms / 16_000);
    if (cat.random() < 0.2 + 0.5 * read('suspicion')) yield { pose: 'sit', dir: 'down', look: 'hero', ms: 900 };
  }
  return true;
}

// Comes to you, sits down next to you and looks up. Follows if you walk away, if it wants to enough.
function* visit(cat: Cat): Part {
  yield* down(cat);
  const { mind } = cat, { read } = mind;
  // A shy cat keeps some distance.
  const shy = read('trust') + 0.4 * read('bold') < 0.45 + 0.2 * read('suspicion');
  for (let i = 0; i < 1 + 3 * read('affection'); i++) {
    const { col, row } = cat.around.hero, far = shy ? 2 : 1;
    const next = DIR_NAMES.map((d): Tile => [col + DIRS[d][0] * far, row + DIRS[d][1] * far]).filter(([c, r]) => cat.isFree(c, r));
    if (!next.length) return false;
    const away = ([c, r]: Tile) => Math.abs(c - cat.tile[0]) + Math.abs(r - cat.tile[1]);
    if (!(yield { walk: next.reduce((a, b) => (away(b) < away(a) ? b : a)), stepMs: pace(cat) * 0.65 })) return false;
    yield { pose: 'sit', dir: 'down', look: 'hero', ms: between(cat, 4000, 14_000) * patience(cat), until: () => cat.heroDistance() > 2 };
    if (cat.heroDistance() <= 2) {
      mind.feel('kept');
      return true;
    }
  }
  mind.feel('ignored');
  return false;
}

function* zoom(cat: Cat): Part {
  yield* down(cat);
  yield { pose: 'crouch', dir: side(cat), ms: between(cat, 700, 1900) };
  for (let i = 2 + Math.floor(cat.random() * 4 * cat.mind.read('energy')); i > 0; i--) yield { walk: somewhere(cat, 14), stepMs: 105 };
  cat.mind.relieve('energy', 0.6);
  yield* sit(cat, 2);
  return true;
}

function* hide(cat: Cat, place: Place): Part {
  if (!(yield* goTo(cat, place))) return false;
  yield { pose: 'loaf', dir: 'down', ms: between(cat, 10_000, 30_000) };
  return true;
}

type Terms = readonly Term<Variable>[];
interface Activity {
  wish: Terms;
  do: (cat: Cat, place: Place) => Part;
  then?: Event; // what it feels when it worked out
  at?: (place: Place, warm: number, cat: Cat) => number | null; // how well a place suits it, or null for not at all
}

// What a cat can do. It wants what adds up to the most, more or less: see `choose` in mind/mind.ts.
const ACTIVITIES = {
  wander: { do: wander, then: 'explored', wish: [[0.45], [0.5, 'restless'], [0.4, 'boredom'], [0.3, 'wonder'], [-0.4, 'fatigue'], [-0.3, 'lazy'], [0.2, 'impatience'], [0.15, 'tide'], [-0.2, 'coziness']] },
  look: { do: look, wish: [[0.4], [0.3, 'patient'], [0.2, 'suspicion'], [0.3, 'daydream'], [0.2, 'smugness', 'high'], [-0.2, 'energy'], [0.15, 'affection', 'near']] },
  wash: { do: wash, then: 'washed', wish: [[0.05], [1.3, 'itch', 'itch'], [0.3, 'tidy'], [0.3, 'irritation'], [0.2, 'anxiety', '!storm'], [0.2, 'contentment'], [-0.3, 'excitement']] },
  rest: {
    do: rest, wish: [[0.1], [0.4, 'lazy'], [0.4, 'coziness'], [0.3, 'chill'], [0.2, 'contentment'], [0.2, 'melancholy'], [-0.5, 'energy', 'playful'], [-0.4, 'boredom'], [0.2, 'nostalgia']],
    at: (place, warm, { mind: { read } }) => 0.5 * warm * (read('cozy') + read('chill')) + (place.soft ? 0.25 * read('cozy') : 0) + (place.high ? 0.5 * read('climber') - 0.25 : 0) + (place.hidden ? 0.3 * read('independent') - 0.1 : 0) - 0.35,
  },
  sleep: {
    do: sleep, wish: [[-0.4], [2.2, 'fatigue', 'fatigue'], [0.3, 'lazy', 'fatigue'], [0.3, 'dark', '!nocturnal'], [0.2, 'coziness'], [-0.5, 'anxiety'], [-0.4, 'excitement'], [-0.4, 'hunger', 'hunger'], [0.15, 'melancholy']],
    at: (place, warm, { mind: { read } }) => (place.view ? null : 0.6 * warm * (read('cozy') + read('chill')) + (place.soft ? 0.35 : 0) + (place.high ? 0.5 * read('climber') - 0.3 : 0) + (place.hidden ? 0.5 * read('anxiety') + 0.2 * read('independent') : 0) - 0.5),
  },
  window: {
    do: lookOutside, then: 'looked', wish: [[0.1], [0.5, 'longing'], [0.4, 'wonder'], [0.3, 'curious', 'boredom'], [0.2, 'daydream'], [0.25, 'melancholy'], [-0.3, 'fatigue'], [-0.4, 'storm', 'sensitive'], [0.2, 'sunny']],
    at: place => (place.view ? 0 : null),
  },
  climb: {
    do: rest, then: 'climbed', wish: [[-0.25], [0.6, 'climber'], [0.3, 'mischief'], [0.3, 'smugness'], [0.25, 'suspicion'], [0.2, 'irritation', 'near'], [-0.4, 'fatigue'], [0.2, 'wonder']],
    at: (place) => (place.high && !place.view ? 0 : null),
  },
  visit: { do: visit, wish: [[-0.1], [0.7, 'loneliness'], [0.6, 'affection'], [0.3, 'sociable', 'trust'], [0.3, 'hunger', 'trust'], [-0.4, 'irritation'], [-0.3, 'anxiety', '!trust'], [-0.4, 'heroMoves'], [0.2, 'mischief'], [-0.3, 'independent'], [0.2, 'curious', '!trust']] },
  zoom: { do: zoom, then: 'ran', wish: [[-0.6], [1.1, 'energy', 'energy'], [0.6, 'excitement'], [0.4, 'mischief'], [0.3, 'dark', 'nocturnal'], [-0.8, 'fatigue'], [-0.3, 'melancholy'], [0.2, 'whim'], [0.2, 'relief']] },
  hide: {
    do: hide, then: 'hid', wish: [[-0.5], [1.4, 'anxiety'], [0.5, 'storm', 'sensitive'], [0.3, 'suspicion'], [0.2, 'irritation', 'independent'], [-0.3, 'bold']],
    at: place => (place.hidden ? 0 : null),
  },
  eat: { do: cat => eatOrDrink(cat, 'hunger'), then: 'ate', wish: [[-0.7], [3.4, 'hunger', 'hunger'], [0.3, 'greedy', 'hunger'], [0.2, 'boredom', 'greedy'], [-0.3, 'anxiety']] },
  drink: { do: cat => eatOrDrink(cat, 'thirst'), then: 'drank', wish: [[-0.7], [3.4, 'thirst', 'thirst'], [0.2, 'warm', 'thirst'], [-0.3, 'anxiety']] },
} satisfies Record<string, Activity>;
export const CAT_ACTIVITIES = Object.keys(ACTIVITIES);

const options = (cat: Cat) => (Object.entries(ACTIVITIES) as [string, Activity][]).flatMap(([activity, { wish, at }]): { activity: string; wish: Terms; place?: PlaceName; suits?: number }[] => {
  if (!at) return [{ activity, wish }];
  return PLACE_NAMES.flatMap(place => {
    const suits = at(placeOf(place), placeOf(place).warm?.(cat.around) ?? 0, cat);
    return suits === null ? [] : [{ activity, wish, place, suits }];
  });
});

export const CAT: PetKind<CatPose> = {
  start: [9, 6],
  asleep: { perch: PLACES.bed.perch, pose: 'sleep' },
  asideMs: 130,
  paint: paintCat,
  shadow: catShadow,
  next(cat) {
    const { activity, place } = cat.mind.choose(options(cat));
    const { do: run, then } = (ACTIVITIES as Record<string, Activity>)[activity];
    return {
      name: activity,
      behavior: (function* (): Doing {
        const worked = yield* run(cat, placeOf(place ?? 'mat'));
        cat.mind.finish(activity, worked);
        if (worked && then) cat.mind.feel(then);
      })(),
    };
  },
};
