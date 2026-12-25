import { distance, type Dir, type Point } from '../space';
import { WALL_H, WORLD_H, WORLD_W } from '../world';
import { catShadow, paintCat } from './catArt';
import type { Event } from './mind/feelings';
import type { Term } from './mind/terms';
import type { Variable } from './mind/variables';
import type { Action, Behavior, Pet, PetKind } from './pet';
import { BOWLS, PLACES, PLACE_NAMES, middleOf, placeOf, type Place, type PlaceName } from './places';

// `watch` is seen from behind, with the tail hanging down.
export type CatPose = 'sit' | 'wash' | 'sleep' | 'loaf' | 'watch' | 'stretch' | 'crouch' | 'eat';
type Cat = Pet<CatPose>;
type Doing = Behavior<CatPose>;
type Part = Generator<Action<CatPose>, boolean, boolean>; // returns whether it worked out

const between = (cat: Cat, from: number, to: number) => from + cat.random() * (to - from);
const pick = <T>(cat: Cat, list: readonly T[]) => list[Math.floor(cat.random() * list.length)];
const side = (cat: Cat): Dir => pick(cat, ['left', 'right'] as const);

// How fast it walks, in art pixels a second, and how long it stays at things.
const pace = ({ mind: { read } }: Cat) => 16_000 / (520 - 130 * read('excitement') - 90 * read('impatience') + 110 * read('fatigue') + 60 * read('daydream') - 50 * read('anxiety'));
const patience = ({ mind: { read } }: Cat) => Math.max(0.35, 0.6 + 0.7 * read('patient') + 0.4 * read('daydream') + 0.3 * read('contentment') - 0.5 * read('boredom') - 0.3 * read('impatience'));

// Somewhere to stroll to. Some cats keep near what they know, and others go far.
function somewhere(cat: Cat, far: number): Point {
  const { read, bondWith } = cat.mind;
  let best = cat.at, most = -Infinity;
  for (let i = 0; i < 12; i++) {
    const to = { x: cat.random() * WORLD_W, y: WALL_H + cat.random() * (WORLD_H - WALL_H) }, away = distance(to, cat.at);
    if (!cat.isFree(to) || away < 24 || away > far) continue;
    const known = PLACE_NAMES.reduce((sum, name) => sum + bondWith(name) / (1 + distance(middleOf(placeOf(name)), to) / 16), 0);
    const score = known * (2 * read('habitual') + read('anxiety') - read('restless')) + away * 0.004 * (read('restless') - read('lazy'))
      + (read('affection') - read('irritation') - read('suspicion')) / (1 + distance(cat.around.hero, to) / 16) + cat.random() * 0.6;
    if (score > most) [best, most] = [to, score];
  }
  return best;
}

const MINUTE = 60_000;

// How long it stays at something, in minutes. Mostly around `typical`, seldom only a moment, and sometimes for ages. Every cat
// has its own idea of how long each thing should take.
function lasts(cat: Cat, activity: string, typical: number) {
  const bell = (cat.random() + cat.random() + cat.random() + cat.random() - 2) * 1.7;
  return Math.min(80, Math.max(0.4, typical * Math.exp(0.6 * bell) * patience(cat) * (0.6 + 1.2 * cat.mind.own('long ' + activity))));
}

// Whether something comes up that it can't ignore, which wasn't so when it settled down.
function interrupted(cat: Cat) {
  const { read } = cat.mind;
  const reasons = ([['hunger', 0.85], ['thirst', 0.85], ['fatigue', 0.9], ['anxiety', 0.8]] as const).filter(([name, much]) => read(name) < much);
  return () => reasons.some(([name, much]) => read(name) > much);
}

// Stays where it is, almost without moving. This is what a cat does most of the time.
function* settle(cat: Cat, minutes: number): Doing {
  const { read, own } = cat.mind, stop = interrupted(cat);
  const inNeed = Math.max(read('hunger'), read('thirst'), read('fatigue')) > 0.8;
  const cares = 0.1 + 0.4 * read('affection') + 0.3 * read('suspicion');
  let left = (inNeed ? Math.min(6, minutes) : minutes) * MINUTE, pose: CatPose = 'loaf', same = 0;
  while (left > 0 && !stop()) {
    if (same-- <= 0) {
      pose = cat.perch === PLACES.sill.perch ? 'watch' : cat.random() < 0.15 + 0.4 * own('sits') ? 'sit' : 'loaf';
      same = Math.floor(cat.random() * 5);
    }
    const ms = Math.min(left, between(cat, 0.4, pose === 'loaf' ? 5 : 2) * MINUTE);
    if (pose === 'watch') yield { pose, dir: 'up', look: pick(cat, ['up', 'up', 'left', 'right'] as const), ms, until: stop };
    else if (pose === 'loaf') yield { pose, dir: 'down', ms, until: stop };
    else yield { pose, dir: 'down', look: cat.heroDistance() < 75 && cat.random() < cares ? 'hero' : pick(cat, ['down', 'down', 'left', 'right'] as const), ms, until: stop };
    left -= ms;
  }
}

function* down(cat: Cat): Doing {
  if (cat.perch) yield { jump: 'down' };
}

// Goes to a place, and up on it.
function* goTo(cat: Cat, name: PlaceName): Part {
  if (cat.placeName === name) return true;
  const place = placeOf(name);
  yield* down(cat);
  const to = place.perch ? place.perch.from.find(cat.isFree) : cat.spotIn(name, place.area!);
  if (!to || !(yield { walk: to, speed: pace(cat) })) return false;
  if (!place.perch) return true;
  // It looks up for a while before it dares to.
  yield { pose: 'sit', dir: 'down', look: 'up', ms: between(cat, 2000, 12_000) };
  yield { pose: 'crouch', ms: 700, dir: name === 'bed' ? 'left' : 'up' };
  yield { jump: place.perch };
  return true;
}

const settleAt = (activity: string, typical: number) => function* (cat: Cat, place: PlaceName | undefined): Part {
  if (place && !(yield* goTo(cat, place))) return false;
  yield* settle(cat, lasts(cat, activity, typical));
  return true;
};

// Has a look around the room, and stays where it ends up.
function* explore(cat: Cat): Part {
  yield* down(cat);
  const { read } = cat.mind;
  for (let i = 1 + Math.floor(cat.random() * (1 + 2 * read('restless'))); i > 0; i--) {
    if (!(yield { walk: somewhere(cat, 80 + 140 * read('restless')), speed: pace(cat) })) return false;
    yield { pose: 'sit', dir: 'down', look: pick(cat, ['left', 'right', 'down'] as const), ms: between(cat, 6000, 40_000) };
  }
  yield* settle(cat, lasts(cat, 'explore', 8));
  return true;
}

// In bouts, with pauses in which it forgets what it was doing.
function* wash(cat: Cat): Part {
  const stop = interrupted(cat);
  for (let left = lasts(cat, 'wash', 3) * MINUTE; left > 0 && !stop();) {
    const ms = between(cat, 6000, 22_000);
    yield { pose: 'wash', dir: 'down', ms };
    cat.mind.relieve('itch', ms / 80_000);
    const pause = between(cat, 5000, 30_000);
    yield { pose: 'sit', dir: 'down', look: 'down', ms: pause };
    left -= ms + pause;
  }
  return true;
}

// Until it has slept enough, or something wakes it.
function* sleep(cat: Cat, place: PlaceName | undefined): Part {
  if (place && !(yield* goTo(cat, place))) return false;
  const { read } = cat.mind;
  yield { pose: 'loaf', dir: 'down', ms: between(cat, 0.3, 3) * MINUTE };
  const enough = 0.03 + 0.3 * cat.random() * (1 - read('lazy'));
  yield {
    pose: 'sleep', dir: cat.random() < cat.mind.own('left side') ? 'left' : 'right', ms: 240 * MINUTE,
    until: () => read('fatigue') < enough || read('hunger') > 0.88 || read('thirst') > 0.88 || read('anxiety') > 0.75 + 0.2 * read('fatigue'),
  };
  yield { pose: 'loaf', dir: 'down', ms: between(cat, 0.3, 4) * MINUTE };
  if (cat.random() < 0.7) yield { pose: 'stretch', dir: side(cat), ms: 2600 };
  return true;
}

const eatOrDrink = (need: 'hunger' | 'thirst') => function* (cat: Cat): Part {
  yield* down(cat);
  const { read } = cat.mind;
  if (!(yield { walk: need === 'hunger' ? BOWLS.food : BOWLS.water, speed: pace(cat) })) {
    // You are in the way, so it waits.
    yield { pose: 'sit', dir: 'down', look: 'hero', ms: between(cat, 0.5, 2) * MINUTE };
    return false;
  }
  // It stops now and then, and a careful cat looks up more.
  for (const enough = 0.25 * cat.random() * (1 - read('greedy')); read(need) > enough;) {
    const ms = between(cat, 5000, 16_000);
    yield { pose: 'eat', dir: 'left', ms };
    cat.mind.relieve(need, ms / 75_000);
    if (cat.random() < 0.2 + 0.5 * read('suspicion')) yield { pose: 'sit', dir: 'down', look: 'hero', ms: between(cat, 2000, 9000) };
  }
  return true;
};

// Comes to you and settles down next to you. If you walk away it seldom follows, and mostly just stays there.
function* visit(cat: Cat): Part {
  yield* down(cat);
  const { mind } = cat, { read } = mind;
  // A shy cat keeps some distance.
  const shy = read('trust') + 0.4 * read('bold') < 0.45 + 0.2 * read('suspicion');
  const gone = () => cat.heroDistance() > 50;
  do {
    const { x, y } = cat.around.hero, turns = Array.from({ length: 16 }, (_, k) => k / 16 * Math.PI * 2);
    // To a side rather than in front of or behind you, where one would hide the other.
    const spots = turns.map(turn => ({ x: x + Math.cos(turn) * (shy ? 34 : 17), y: y + Math.sin(turn) * (shy ? 24 : 9) }))
      .filter(cat.isFree).map(spot => ({ spot, cost: distance(spot, cat.at) - 0.8 * Math.abs(spot.x - x) + between(cat, 0, 8) }));
    if (!spots.length) return false;
    if (!(yield { walk: spots.reduce((a, b) => (b.cost < a.cost ? b : a)).spot, speed: pace(cat) * 1.2 })) return false;
    yield { pose: 'sit', dir: 'down', look: 'hero', ms: between(cat, 0.4, 2) * MINUTE, until: gone };
    if (!gone()) {
      mind.feel('kept');
      break;
    }
    mind.feel('ignored');
  } while (cat.random() < 0.6 * read('affection') * (1 - read('lazy')));
  yield* settle(cat, lasts(cat, 'visit', 10));
  return true;
}

function* zoom(cat: Cat): Part {
  yield* down(cat);
  yield { pose: 'crouch', dir: side(cat), ms: between(cat, 900, 2500) };
  for (let i = 2 + Math.floor(cat.random() * 4 * cat.mind.read('energy')); i > 0; i--) yield { walk: somewhere(cat, 230), speed: 150 };
  cat.mind.relieve('energy', 0.8);
  yield* settle(cat, lasts(cat, 'zoom', 6));
  return true;
}

type Terms = readonly Term<Variable>[];
interface Activity {
  wish: Terms;
  do: (cat: Cat, place: PlaceName | undefined) => Part;
  then?: Event; // what it feels when it worked out
  at?: (place: Place, warm: number, cat: Cat) => number | null; // how well a place suits it, or null for not at all
  still?: boolean; // it can do this right where it is
  vital?: boolean; // see Option in mind/mind.ts
  idle?: boolean;
}

// What a cat can do. It wants what adds up to the most, more or less: see `choose` in mind/mind.ts. These are only what
// cats have in common. How much each of the terms matters, and what else does, is different for every cat.
const ACTIVITIES = {
  // Nothing in particular, right here. Everything else has to be worth getting up for.
  stay: { do: settleAt('stay', 14), still: true, idle: true, wish: [[0.75], [0.3, 'lazy'], [0.3, 'coziness'], [0.2, 'patient'], [0.2, 'daydream'], [0.2, 'contentment'], [-0.4, 'boredom'], [-0.2, 'restless']] },
  explore: { do: explore, then: 'explored', wish: [[0], [0.4, 'restless'], [0.6, 'boredom'], [0.4, 'wonder'], [0.4, 'novelty', 'curious'], [-0.4, 'fatigue'], [-0.2, 'lazy'], [0.2, 'impatience'], [-0.2, 'coziness']] },
  wash: { do: wash, then: 'washed', still: true, wish: [[-0.1], [1.5, 'itch', 'itch'], [0.2, 'tidy'], [0.2, 'irritation'], [0.2, 'anxiety', '!storm'], [-0.2, 'excitement']] },
  rest: {
    do: settleAt('rest', 20), wish: [[0.35], [0.3, 'coziness'], [0.5, 'chill'], [0.2, 'melancholy'], [-0.4, 'energy', 'playful'], [0.2, 'nostalgia'], [0.2, 'fatigue']],
    at: (place, warm, { mind: { read } }) => 0.5 * warm * (read('cozy') + read('chill')) + (place.soft ? 0.25 * read('cozy') : 0) + (place.high ? 0.5 * read('climber') - 0.45 : 0) + (place.hidden ? 0.3 * read('independent') - 0.1 : 0) - 0.35,
  },
  sleep: {
    do: sleep, still: true, wish: [[-0.4], [2.6, 'fatigue', 'fatigue'], [3, 'fatigue', 'fatigue', 'fatigue', 'fatigue', 'fatigue', 'fatigue', 'fatigue', 'fatigue'], [0.3, 'lazy', 'fatigue'], [0.3, 'dark', '!nocturnal'], [0.2, 'coziness'], [-0.4, 'anxiety'], [-0.3, 'excitement'], [-0.4, 'hunger', 'hunger'], [-6, 'hunger', 'hunger', 'hunger', 'hunger', 'hunger', 'hunger', 'hunger', 'hunger'], [-6, 'thirst', 'thirst', 'thirst', 'thirst', 'thirst', 'thirst', 'thirst', 'thirst']], vital: true,
    at: (place, warm, { mind: { read } }) => (place.view ? null : 0.6 * warm * (read('cozy') + read('chill')) + (place.soft ? 0.35 : 0) + (place.high ? 0.5 * read('climber') - 0.5 : 0) + (place.hidden ? 0.5 * read('anxiety') + 0.2 * read('independent') : 0) - 0.3),
  },
  window: {
    do: settleAt('window', 16), then: 'looked', wish: [[0.1], [0.5, 'longing'], [0.4, 'wonder'], [0.4, 'curious', 'boredom'], [0.2, 'daydream'], [0.25, 'melancholy'], [-0.3, 'fatigue'], [-0.4, 'storm', 'sensitive'], [0.2, 'sunny']],
    at: place => (place.view ? 0 : null),
  },
  climb: {
    do: settleAt('climb', 18), then: 'climbed', wish: [[-0.5], [0.7, 'climber'], [0.3, 'mischief'], [0.3, 'smugness'], [0.25, 'suspicion'], [0.2, 'irritation', 'near'], [-0.4, 'fatigue'], [0.2, 'wonder']],
    at: place => (place.high && !place.view ? 0 : null),
  },
  visit: { do: visit, wish: [[-0.15], [0.7, 'loneliness'], [0.6, 'affection'], [0.3, 'sociable', 'trust'], [0.3, 'hunger', 'trust'], [-0.4, 'irritation'], [-0.3, 'anxiety', '!trust'], [-0.6, 'heroMoves'], [0.2, 'mischief'], [-0.3, 'independent'], [0.2, 'curious', '!trust'], [-0.5, 'near']] },
  zoom: { do: zoom, then: 'ran', wish: [[-1], [1.3, 'energy', 'energy'], [0.5, 'excitement'], [0.4, 'mischief'], [0.3, 'dark', 'nocturnal'], [-0.8, 'fatigue'], [-0.3, 'melancholy'], [0.2, 'whim'], [0.2, 'relief']] },
  hide: {
    do: settleAt('hide', 15), then: 'hid', wish: [[-0.6], [1.6, 'anxiety'], [0.5, 'storm', 'sensitive'], [0.3, 'suspicion'], [0.2, 'irritation', 'independent'], [-0.3, 'bold']],
    at: place => (place.hidden ? 0 : null),
  },
  eat: { do: eatOrDrink('hunger'), then: 'ate', vital: true, wish: [[-0.9], [3.6, 'hunger', 'hunger'], [8, 'hunger', 'hunger', 'hunger', 'hunger', 'hunger', 'hunger', 'hunger', 'hunger'], [0.3, 'greedy', 'hunger'], [-0.2, 'anxiety']] },
  drink: { do: eatOrDrink('thirst'), then: 'drank', vital: true, wish: [[-0.9], [3.6, 'thirst', 'thirst'], [8, 'thirst', 'thirst', 'thirst', 'thirst', 'thirst', 'thirst', 'thirst', 'thirst'], [0.2, 'warm', 'thirst'], [-0.2, 'anxiety']] },
} satisfies Record<string, Activity>;
export const CAT_ACTIVITIES = Object.keys(ACTIVITIES);

interface CatOption { activity: string; wish: Terms; place?: PlaceName; suits: number; vital?: boolean; idle?: boolean }
function options(cat: Cat, found: boolean): CatOption[] {
  const { read } = cat.mind, here = cat.placeName;
  const effort = Math.max(0.1, 0.45 + 0.35 * read('lazy') + 0.25 * read('coziness') + 0.2 * read('fatigue') - 0.25 * read('restless') - 0.25 * read('boredom'));
  const all = (Object.entries(ACTIVITIES) as [string, Activity][]).flatMap(([activity, { wish, at, still, vital, idle }]): CatOption[] => {
    const right = still ? [{ activity, wish, vital, idle, suits: 0 }] : [];
    if (!at) return still ? right : [{ activity, wish, vital, suits: -effort }];
    return [...right, ...PLACE_NAMES.flatMap(place => {
      const suits = at(placeOf(place), placeOf(place).warm?.(cat.around) ?? 0, cat);
      return suits === null ? [] : [{ activity, wish, place, vital, suits: suits - (place === here ? 0 : effort) }];
    })];
  });
  return found ? all.filter(({ activity, place }) => (activity === 'stay' || activity === 'sleep') && !place) : all;
}

export const CAT: PetKind<CatPose> = {
  start: { x: 152, y: 109 },
  body: { wide: 6, deep: 2 },
  asleep: { perch: PLACES.bed.perch, pose: 'sleep' },
  asideSpeed: 90,
  paint: paintCat,
  shadow: catShadow,
  next(cat, found) {
    const { activity, place } = cat.mind.choose(options(cat, found));
    const { do: run, then } = (ACTIVITIES as Record<string, Activity>)[activity];
    return {
      name: activity,
      behavior: (function* (): Doing {
        const worked = yield* run(cat, place);
        cat.mind.finish(activity, worked);
        if (worked && then) cat.mind.feel(then);
      })(),
    };
  },
};
