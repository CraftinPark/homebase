import { distance, type Dir, type Point } from '../space';
import { thingNamed, WALL_H, WORLD_H, WORLD_W } from '../world';
import type { Interest, Spot } from './gaze';
import { catShadow, paintCat } from './catArt';
import type { Event } from './mind/feelings';
import type { Term } from './mind/terms';
import type { Variable } from './mind/variables';
import type { Action, Around, Behavior, Pet, PetKind } from './pet';
import { BOWLS, PLACES, PLACE_NAMES, middleOf, placeOf, type Place, type PlaceName } from './places';

// `watch` is seen from behind, with the tail hanging down. In `sprawl` it sleeps on its side, and in `spin` it is after its own tail.
export type CatPose = 'sit' | 'wash' | 'sleep' | 'loaf' | 'watch' | 'stretch' | 'crouch' | 'eat'
  | 'lick' | 'roll' | 'scratch' | 'knead' | 'yawn' | 'sprawl' | 'bat' | 'spin';
type Cat = Pet<CatPose>;
type Doing = Behavior<CatPose>;
type Part = Generator<Action<CatPose>, boolean, boolean>; // returns whether it worked out

const between = (cat: Cat, from: number, to: number) => from + cat.random() * (to - from);
const pick = <T>(cat: Cat, list: readonly T[]) => list[Math.floor(cat.random() * list.length)];
const side = (cat: Cat): Dir => pick(cat, ['left', 'right'] as const);

// How fast it walks, in art pixels a second, and how long it stays at things.
const pace = ({ mind: { read } }: Cat) => 16_000 / (860 - 130 * read('excitement') - 90 * read('impatience') + 110 * read('fatigue') + 60 * read('daydream') - 50 * read('anxiety'));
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

const isHighUp = (cat: Cat) => cat.perch === PLACES.shelf.perch;

// How long it stays at something, in minutes. Mostly around `typical`, seldom only a moment, and sometimes for ages. Every cat
// has its own idea of how long each thing should take.
function lasts(cat: Cat, activity: string, typical: number) {
  const bell = (cat.random() + cat.random() + cat.random() + cat.random() - 2) * 1.7;
  // In a lively spell nothing holds it for long, except up on the bookcase, or it would be right down again.
  const lively = cat.mind.read('lively'), hold = isHighUp(cat) ? 0.8 : 0.08;
  return Math.min(80, Math.max(0.4 - 0.25 * lively, (1 - (1 - hold) * lively) * typical * Math.exp(0.6 * bell) * patience(cat) * (0.6 + 1.2 * cat.mind.own('long ' + activity))));
}

// Whether something comes up that it can't ignore, which wasn't so when it settled down.
function interrupted(cat: Cat) {
  const { read } = cat.mind;
  const reasons = ([['hunger', 0.85], ['thirst', 0.85], ['fatigue', 0.9], ['anxiety', 0.8]] as const).filter(([name, much]) => read(name) < much);
  return () => reasons.some(([name, much]) => read(name) > much);
}

// Stays where it is, almost without moving. This is what a cat does most of the time.
function* settle(cat: Cat, minutes: number): Doing {
  const { read, own } = cat.mind, needed = interrupted(cat), calm = read('lively') < 0.5;
  const stop = () => needed() || (calm && !isHighUp(cat) && read('lively') > 0.5);
  const inNeed = Math.max(read('hunger'), read('thirst'), read('fatigue')) > 0.8;
  let left = (inNeed ? Math.min(6, minutes) : minutes) * MINUTE, pose: CatPose = 'loaf', same = 0, back = false;
  while (left > 0 && !stop()) {
    if (same-- <= 0) {
      pose = cat.perch === PLACES.sill.perch ? 'watch' : cat.random() < 0.15 + 0.4 * own('sits') ? 'sit' : 'loaf';
      same = Math.floor(cat.random() * 5);
      // With its back to us now and then, mostly when the room is on that side.
      back = pose === 'sit' && !cat.perch && cat.random() < 0.5 * (cat.at.y - WALL_H) / (WORLD_H - WALL_H);
    }
    const ms = Math.min(left, between(cat, 0.4, pose === 'loaf' ? 5 : 2) * MINUTE);
    yield { pose, dir: pose === 'watch' || back ? 'up' : 'down', ms, until: stop };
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
  yield { pose: 'sit', dir: name === 'bed' ? 'down' : 'up', look: spotOf(name), ms: between(cat, 2000, 12_000) };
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
    yield { pose: 'sit', dir: cat.random() < 0.3 ? 'up' : 'down', ms: between(cat, 6000, 40_000) };
  }
  yield* settle(cat, lasts(cat, 'explore', 8));
  return true;
}

// In bouts, with pauses in which it forgets what it was doing.
function* wash(cat: Cat): Part {
  const stop = interrupted(cat);
  for (let left = Math.max(0.5, lasts(cat, 'wash', 3)) * MINUTE; left > 0 && !stop();) {
    // Its face with a paw, or its fur, or an ear with a hind leg.
    const luck = cat.random(), pose = luck < 0.42 ? 'wash' : luck < 0.88 ? 'lick' : 'scratch', ms = pose === 'scratch' ? between(cat, 1800, 4000) : between(cat, 6000, 22_000);
    yield { pose, dir: pose === 'wash' ? 'down' : side(cat), ms };
    cat.mind.relieve('itch', ms / 80_000);
    const pause = between(cat, 5000, 30_000);
    yield { pose: 'sit', dir: 'down', ms: pause };
    left -= ms + pause;
  }
  return true;
}

// Until it has slept enough, or something wakes it.
function* sleep(cat: Cat, place: PlaceName | undefined): Part {
  if (place && !(yield* goTo(cat, place))) return false;
  const { read, own } = cat.mind, at = cat.placeName;
  if (at && placeOf(at).soft && cat.random() < 0.3 + 0.6 * own('kneads')) yield { pose: 'knead', dir: 'down', ms: between(cat, 8000, 30_000) };
  yield { pose: 'loaf', dir: 'down', ms: between(cat, 0.3, 3) * MINUTE };
  if (cat.random() < 0.5) yield { pose: 'yawn', dir: 'down', ms: 1900 };
  const enough = 0.03 + 0.3 * cat.random() * (1 - read('lazy'));
  const until = () => read('fatigue') < enough || (read('lively') > 0.5 && read('fatigue') < 0.45) || read('hunger') > 0.88 || read('thirst') > 0.88 || read('anxiety') > 0.75 + 0.2 * read('fatigue');
  // It hardly moves while it naps, and only turns over now and then. On its side when it feels safe and warm, but not where it could fall.
  const loose = cat.perch ? 0 : 0.1 + 0.5 * read('security') * (1 - read('chill'));
  while (!until()) yield { pose: cat.random() < loose ? 'sprawl' : 'sleep', dir: cat.random() < own('left side') ? 'left' : 'right', ms: between(cat, 25, 90) * MINUTE, until };
  yield { pose: 'loaf', dir: 'down', ms: between(cat, 0.2, 2) * MINUTE };
  if (cat.random() < 0.6) yield { pose: 'yawn', dir: 'down', ms: 1900 };
  if (cat.random() < 0.8) yield { pose: 'stretch', dir: side(cat), ms: 2600 };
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
    yield { pose: 'eat', dir: 'right', ms };
    cat.mind.relieve(need, ms / 75_000);
    if (cat.random() < 0.2 + 0.5 * read('suspicion')) yield { pose: 'sit', dir: 'down', look: 'hero', ms: between(cat, 2000, 9000) };
  }
  // It cleans its mouth after a meal.
  if (need === 'hunger') yield { pose: 'wash', dir: 'down', ms: between(cat, 5000, 14_000) };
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
      // It shows you its belly.
      if (!shy && cat.random() < 0.15 + 0.5 * read('affection')) yield { pose: 'roll', dir: side(cat), ms: between(cat, 4000, 9000) };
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

// Drops on its side and rolls over its back, and may stay there for a moment.
function* roll(cat: Cat): Part {
  yield* down(cat);
  if (cat.placeName !== 'mat' && cat.random() < 0.4) yield* goTo(cat, 'mat');
  const dir = side(cat);
  for (let i = 1 + Math.floor(cat.random() * 3); i > 0; i--) {
    yield { pose: 'roll', dir, ms: between(cat, 3500, 8000) };
    yield { pose: 'sit', dir: 'down', ms: between(cat, 1500, 6000) };
  }
  cat.mind.relieve('itch', 0.1);
  return true;
}

// Something small that only a cat sees: it watches it, gets ready, and pounces.
function* hunt(cat: Cat): Part {
  yield* down(cat);
  for (let i = 1 + Math.floor(cat.random() * 3); i > 0; i--) {
    const to = somewhere(cat, 75), dir: Dir = to.x < cat.at.x ? 'left' : 'right';
    yield { pose: 'sit', dir: 'down', look: { ...to, z: 0 }, ms: between(cat, 1200, 5000) };
    yield { pose: 'crouch', dir, ms: between(cat, 1000, 3200) };
    if (!(yield { walk: to, speed: 125 })) return false;
    yield { pose: 'bat', dir, ms: between(cat, 1500, 5000) };
  }
  cat.mind.relieve('energy', 0.25);
  return true;
}

function* chaseTail(cat: Cat): Part {
  yield* down(cat);
  yield { pose: 'sit', dir: 'down', ms: between(cat, 800, 2500) };
  yield { pose: 'spin', dir: 'down', ms: between(cat, 2200, 5000) };
  yield { pose: 'sit', dir: 'down', ms: between(cat, 3000, 9000) };
  cat.mind.relieve('energy', 0.3);
  return true;
}

type Terms = readonly Term<Variable>[];
interface Activity {
  wish: Terms;
  do: (cat: Cat, place: PlaceName | undefined) => Part;
  then?: Event; // what it feels when it worked out
  at?: (place: Place, warm: number, cat: Cat) => number | null; // how well a place suits it, or null for not at all
  lively?: number; // how much it belongs to a lively spell, or below 0 to the quiet in between. The same for all cats
  still?: boolean; // it can do this right where it is
  vital?: boolean; // see Option in mind/mind.ts
  idle?: boolean;
}

// What a cat can do. It wants what adds up to the most, more or less: see `choose` in mind/mind.ts. These are only what
// cats have in common. How much each of the terms matters, and what else does, is different for every cat.
const ACTIVITIES = {
  // Nothing in particular, right here. Everything else has to be worth getting up for.
  stay: { do: settleAt('stay', 14), lively: -1.3, still: true, idle: true, wish: [[0.75], [0.3, 'lazy'], [0.3, 'coziness'], [0.2, 'patient'], [0.2, 'daydream'], [0.2, 'contentment'], [-0.4, 'boredom'], [-0.2, 'restless'], [-0.8, 'pestered', 'near']] },
  explore: { do: explore, lively: 0.8, then: 'explored', wish: [[0], [0.4, 'restless'], [0.6, 'boredom'], [0.4, 'wonder'], [0.4, 'novelty', 'curious'], [-0.4, 'fatigue'], [-0.2, 'lazy'], [0.2, 'impatience'], [-0.2, 'coziness']] },
  wash: { do: wash, lively: 0.35, then: 'washed', still: true, wish: [[-0.1], [1.5, 'itch', 'itch'], [0.2, 'tidy'], [0.2, 'irritation'], [0.2, 'anxiety', '!storm'], [-0.2, 'excitement']] },
  rest: {
    do: settleAt('rest', 20), lively: -1, wish: [[0.35], [0.3, 'coziness'], [0.5, 'chill'], [0.2, 'melancholy'], [-0.4, 'energy', 'playful'], [0.2, 'nostalgia'], [0.2, 'fatigue']],
    at: (place, warm, { mind: { read } }) => 0.5 * warm * (read('cozy') + read('chill')) + (place.soft ? 0.25 * read('cozy') : 0) + (place.high ? 0.5 * read('climber') - 0.45 : 0) + (place.hidden ? 0.3 * read('independent') - 0.1 : 0) - 0.35,
  },
  sleep: {
    do: sleep, lively: -1.2, still: true, wish: [[-0.4], [2.6, 'fatigue', 'fatigue'], [3, 'fatigue', 'fatigue', 'fatigue', 'fatigue', 'fatigue', 'fatigue', 'fatigue', 'fatigue'], [0.3, 'lazy', 'fatigue'], [0.3, 'dark', '!nocturnal'], [0.2, 'coziness'], [-0.4, 'anxiety'], [-0.3, 'excitement'], [-0.4, 'hunger', 'hunger'], [-6, 'hunger', 'hunger', 'hunger', 'hunger', 'hunger', 'hunger', 'hunger', 'hunger'], [-6, 'thirst', 'thirst', 'thirst', 'thirst', 'thirst', 'thirst', 'thirst', 'thirst']], vital: true,
    at: (place, warm, { mind: { read } }) => (place.view ? null : 0.6 * warm * (read('cozy') + read('chill')) + (place.soft ? 0.35 : 0) + (place.high ? 0.5 * read('climber') - 0.5 : 0) + (place.hidden ? 0.5 * read('anxiety') + 0.2 * read('independent') : 0) - 0.3),
  },
  window: {
    do: settleAt('window', 16), then: 'looked', wish: [[0.1], [0.5, 'longing'], [0.4, 'wonder'], [0.4, 'curious', 'boredom'], [0.2, 'daydream'], [0.25, 'melancholy'], [-0.3, 'fatigue'], [-0.4, 'storm', 'sensitive'], [0.2, 'sunny']],
    at: place => (place.view ? 0 : null),
  },
  climb: {
    do: settleAt('climb', 18), lively: -0.2, then: 'climbed', wish: [[-0.5], [0.7, 'climber'], [0.3, 'mischief'], [0.3, 'smugness'], [0.25, 'suspicion'], [0.2, 'irritation', 'near'], [0.6, 'pestered'], [-0.4, 'fatigue'], [0.2, 'wonder']],
    at: place => (place.high && !place.view ? 0 : null),
  },
  visit: { do: visit, lively: 0.4, wish: [[-0.15], [0.7, 'loneliness'], [0.6, 'affection'], [0.3, 'sociable', 'trust'], [0.3, 'hunger', 'trust'], [-0.4, 'irritation'], [-0.3, 'anxiety', '!trust'], [-0.6, 'heroMoves'], [0.2, 'mischief'], [-0.3, 'independent'], [0.2, 'curious', '!trust'], [-0.5, 'near'], [-1, 'pestered']] },
  zoom: { do: zoom, lively: 0.6, then: 'ran', wish: [[-1], [1.3, 'energy', 'energy'], [0.5, 'excitement'], [0.4, 'mischief'], [0.3, 'dark', 'nocturnal'], [-0.8, 'fatigue'], [-0.3, 'melancholy'], [0.2, 'whim'], [0.2, 'relief']] },
  roll: { do: roll, lively: 0.8, wish: [[-0.35], [0.4, 'contentment'], [0.3, 'near', 'trust'], [0.3, 'affection'], [0.3, 'playful'], [0.3, 'warm'], [-0.5, 'anxiety'], [-0.3, 'suspicion'], [0.2, 'whim']] },
  hunt: { do: hunt, then: 'ran', lively: 1.3, wish: [[-0.3], [0.6, 'energy', 'playful'], [0.4, 'excitement'], [0.3, 'curious', 'wonder'], [0.3, 'mischief'], [0.2, 'hunger'], [-0.6, 'fatigue'], [-0.2, 'melancholy']] },
  chaseTail: { do: chaseTail, then: 'ran', lively: 1.1, wish: [[-0.45], [0.6, 'playful', 'excitement'], [0.4, 'mischief'], [0.3, 'boredom'], [0.3, 'whim'], [-0.6, 'fatigue'], [-0.3, 'patient']] },
  hide: {
    do: settleAt('hide', 15), then: 'hid', wish: [[-0.6], [1.6, 'anxiety'], [0.5, 'storm', 'sensitive'], [0.3, 'suspicion'], [0.2, 'irritation', 'independent'], [0.7, 'pestered'], [-0.3, 'bold']],
    at: place => (place.hidden ? 0 : null),
  },
  eat: { do: eatOrDrink('hunger'), then: 'ate', vital: true, wish: [[-0.9], [3.6, 'hunger', 'hunger'], [8, 'hunger', 'hunger', 'hunger', 'hunger', 'hunger', 'hunger', 'hunger', 'hunger'], [0.3, 'greedy', 'hunger'], [-0.2, 'anxiety']] },
  drink: { do: eatOrDrink('thirst'), then: 'drank', vital: true, wish: [[-0.9], [3.6, 'thirst', 'thirst'], [8, 'thirst', 'thirst', 'thirst', 'thirst', 'thirst', 'thirst', 'thirst', 'thirst'], [0.2, 'warm', 'thirst'], [-0.2, 'anxiety']] },
} satisfies Record<string, Activity>;
export const CAT_ACTIVITIES = Object.keys(ACTIVITIES);

const spotOf = (name: PlaceName): Spot => {
  const { perch } = placeOf(name), { x, y } = middleOf(placeOf(name)), deep = perch && Math.max(WALL_H, perch.base);
  return perch ? { x: perch.x, y: deep!, z: deep! - perch.y } : { x, y, z: 0 };
};
const PLAYER: Spot = { x: thingNamed('music').x + 20, y: thingNamed('music').y + 22, z: 14 };

// Where it would have to go for something, if anywhere.
function goalOf(cat: Cat, { activity, place }: CatOption): Interest['at'] {
  if (place) return place === cat.placeName ? null : spotOf(place);
  if (activity === 'visit') return cat.heroSpot;
  return activity === 'eat' ? { ...BOWLS.food, x: 232, z: 0 } : activity === 'drink' ? { ...BOWLS.water, x: 232, z: 0 } : null;
}

// What it may look at. Mostly that is what it has on its mind: what it feels like doing, even if it never gets up for it.
function interests(cat: Cat): Interest[] {
  const { mind } = cat, { read, own } = mind;
  const dwell = 1000 * Math.max(2, 5 + 5 * read('patient') + 6 * read('daydream') - 3 * read('excitement') - 3 * read('anxiety') - 2 * read('impatience'));
  const near = 1 / (1 + cat.heroDistance() / 90);
  const all = options(cat, false), scores = mind.weigh(all), best = Math.max(...scores);
  const wishes = all.flatMap((option, i): Interest[] => {
    const at = goalOf(cat, option);
    return at ? [{ name: option.activity === 'visit' ? 'hero' : option.place ?? option.activity, at, weight: Math.exp((scores[i] - best) / 0.3), ms: dwell }] : [];
  });
  const total = wishes.reduce((sum, { weight }) => sum + weight, 0) || 1;
  // Something small that only a cat sees: it moves over the floor or up the wall.
  const x = 20 + cat.random() * (WORLD_W - 40), y = WALL_H + cat.random() * (WORLD_H - WALL_H), high = cat.random() < 0.3 ? 40 * cat.random() : 0;
  const others: Interest[] = [
    { name: 'hero', at: cat.heroSpot, weight: near * (0.4 + 1.2 * read('affection') + 1.2 * read('suspicion') + 0.6 * read('loneliness') + 0.5 * read('curious') + 0.8 * read('pestered') - 0.5 * read('independent')), ms: dwell * (1 + read('affection') + read('suspicion')) },
    { name: 'window', at: outside(cat), weight: (cat.perch === PLACES.sill.perch ? 4 : 0.4) * (0.3 + read('wonder') + read('longing') + 0.5 * read('storm')), ms: dwell },
    { name: 'player', at: PLAYER, weight: read('music') * (0.2 + 0.6 * read('curious')), ms: dwell },
    { name: 'nothing', at: { x, y: high ? WALL_H : y, z: high }, weight: 0.3 + 0.5 * read('daydream') + 0.6 * read('sensitive') * read('whim') + 0.4 * read('boredom'), ms: dwell },
    { name: 'rest', at: null, weight: 0.2 + 0.5 * read('coziness') + 0.3 * read('contentment'), ms: dwell * 1.5 },
    { name: 'doze', at: null, weight: Math.max(0, 0.9 * read('fatigue') + 0.4 * read('coziness') - 0.5 * read('excitement') - 0.5 * read('anxiety') - 0.2), ms: dwell * 4 },
  ];
  return [...wishes.map(wish => ({ ...wish, weight: 1.4 * wish.weight / total })), ...others.map(o => ({ ...o, weight: o.weight * (0.3 + 1.4 * own('eyes ' + o.name)) }))];
}

// Behind the window, a little to one side.
const outside = (cat: Cat): Spot => ({ x: 120 + between(cat, -45, 45), y: WALL_H - 30, z: between(cat, 0, 45) });

// What makes it look up at once, or not.
function notices(cat: Cat, before: Around): Interest | null {
  const { mind: { read }, around, gaze } = cat, awake = gaze.looksAt === 'doze' ? 0.4 : 1;
  const near = 1 / (1 + cat.heroDistance() / 90), ms = 5000 + 6000 * read('curious');
  if (around.hero.moving && !before.hero.moving && gaze.looksAt !== 'hero') {
    if (cat.random() < awake * near * (0.3 + 0.5 * read('curious') + 0.5 * read('suspicion') + 0.4 * read('affection') - 0.3 * read('daydream'))) return { name: 'hero', weight: 1, at: cat.heroSpot, ms };
  }
  if (around.music !== before.music && cat.random() < awake * (0.4 + 0.5 * read('curious'))) return { name: 'player', weight: 1, at: PLAYER, ms };
  if (around.storm > 0.6 && before.storm <= 0.6) return { name: 'window', weight: 1, at: outside(cat), ms };
  return null;
}

// Looks at where it could go before it gets up, and sometimes elsewhere and back, as if it wasn't sure.
function* consider(cat: Cat, option: CatOption): Doing {
  const at = goalOf(cat, option), { read } = cat.mind;
  if (!at || read('hunger') > 0.95 || read('thirst') > 0.95) return;
  const look = typeof at === 'function' ? 'hero' as const : at, pose: CatPose = cat.perch === PLACES.sill.perch ? 'watch' : 'sit';
  const dir: Dir = pose === 'watch' ? 'up' : 'down';
  yield { pose, dir, look, ms: between(cat, 1500, 6000) };
  if (cat.random() < 0.2 + 0.4 * read('patient') + 0.3 * read('anxiety')) {
    yield { pose, dir, ms: between(cat, 2000, 9000) };
    yield { pose, dir, look, ms: between(cat, 1000, 3500) };
  }
}

interface CatOption { activity: string; wish: Terms; place?: PlaceName; suits: number; vital?: boolean; idle?: boolean }
function options(cat: Cat, found: boolean): CatOption[] {
  const { read } = cat.mind, here = cat.placeName;
  const lively = read('lively');
  const effort = (1 - 0.7 * lively) * Math.max(0.1, 0.45 + 0.35 * read('lazy') + 0.25 * read('coziness') + 0.2 * read('fatigue') - 0.25 * read('restless') - 0.25 * read('boredom') - 0.3 * read('pestered') * read('near'));
  // After being made to move again and again, it would rather be where you aren't.
  const avoids = (place: PlaceName) => read('pestered') * Math.max(0, 1 - distance(middleOf(placeOf(place)), cat.around.hero) / 90);
  const all = (Object.entries(ACTIVITIES) as [string, Activity][]).flatMap(([activity, { wish, at, still, vital, idle }]): CatOption[] => {
    const right = still ? [{ activity, wish, vital, idle, suits: 0 }] : [];
    if (!at) return still ? right : [{ activity, wish, vital, suits: -effort }];
    return [...right, ...PLACE_NAMES.flatMap(place => {
      const suits = at(placeOf(place), placeOf(place).warm?.(cat.around) ?? 0, cat);
      return suits === null ? [] : [{ activity, wish, place, vital, suits: suits - (place === here ? 0 : effort) - avoids(place) }];
    })];
  });
  // Between the spells it is a little quieter than its wishes alone would make it.
  for (const option of all) option.suits += ((ACTIVITIES as Record<string, Activity>)[option.activity].lively ?? 0) * (lively - 0.2);
  return found ? all.filter(({ activity, place }) => (activity === 'stay' || activity === 'sleep') && !place) : all;
}

export const CAT: PetKind<CatPose> = {
  start: { x: 152, y: 109 },
  body: { wide: 6, deep: 2 },
  asleep: { perch: PLACES.bed.perch, pose: 'sleep' },
  sleeps: ['sleep', 'sprawl'],
  asideSpeed: 45,
  watches: ['sit', 'loaf', 'watch'],
  eyes: 8,
  interests(cat, now) {
    // A slow blink at you, to say that all is well.
    if (cat.gaze.looksAt === 'hero' && cat.random() < cat.mind.read('trust') * cat.mind.read('affection')) {
      cat.gaze.blinkSlowly(now);
      return [{ name: 'hero', at: cat.heroSpot, weight: 1, ms: 5000 }];
    }
    return interests(cat);
  },
  notices,
  paint: paintCat,
  shadow: catShadow,
  next(cat, found) {
    const option = cat.mind.choose(options(cat, found)), { activity, place } = option;
    const { do: run, then } = (ACTIVITIES as Record<string, Activity>)[activity];
    return {
      name: activity,
      behavior: (function* (): Doing {
        yield* consider(cat, option);
        const worked = yield* run(cat, place);
        cat.mind.finish(activity, worked);
        if (worked && then) cat.mind.feel(then);
      })(),
    };
  },
};
