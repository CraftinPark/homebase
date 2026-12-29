import type { Standing } from '../shadows';
import type { Painter } from '../sprites';
import { Gaze, ahead, type Interest, type Look, type Spot } from './gaze';
import { Mind, newMind } from './mind/mind';
import { PLACE_NAMES, isPlace, middleOf, placeAt, placeOf } from './places';
import { DIRS, dirOf, distance, follow, type Body, type Box, type Dir, type Point } from '../space';
import { SPACE, WALL_H } from '../world';

// What every pet has in common: it lives in the room by itself, one behavior after another. What it can do, and how
// often, is up to its kind, such as in cat.ts, and to its mind, in mind/.

// Places above the floor. A pet's feet are at (x, y), and it covers what ends above `base`. It jumps there from a point on the floor.
export interface Perch { x: number; y: number; base: number; from: Point[] }
// What a pet notices.
export interface Around {
  hero: Point & { dir: Dir; moving: boolean };
  sunny: boolean; // the sun falls on the floor
  dark: number; // from 0, day, to 1, night
  music: boolean;
  lamp: boolean; // the floor lamp is on
  gloomy: number; // clouds and rain, from 0 to 1
  storm: number;
  room: string; // how the room looks
  clock: number; // the time of day, from 0 to 1
}

// One thing to do. A behavior yields them in turn, and gets back whether it worked out: a walk can fail.
export type Action<Pose> =
  | { walk: Point; speed: number } // in art pixels a second
  | { jump: Perch | 'down' }
  | { pose: Pose; ms: number; look?: Spot | 'hero'; dir?: Dir; until?: () => boolean };
// Without `look`, it looks at whatever interests it.
export type Behavior<Pose> = Generator<Action<Pose>, void, boolean>;

export interface PetView<Pose> {
  x: number; y: number; // the middle of its feet, in art pixels but not rounded
  base: number; // it covers what ends above this
  pose: Pose | 'walk' | 'jump';
  dir: Dir; // of its body
  look: Look; // of its head and eyes
  time: number; // milliseconds in this pose
  stride: number; // how far through two steps of each leg, from 0 to 1
}

// A pet at one moment, ready to be painted with the furniture.
export interface Figure {
  base: number;
  shadow: Standing | null; // null in the air
  perched: boolean; // on furniture, not on the floor
  paint(p: Painter): void;
}

export interface PetKind<Pose extends string> {
  start: Point;
  body: Body;
  asleep: { perch: Perch; pose: Pose }; // where it is for people who prefer less motion
  sleeps: readonly Pose[]; // the poses in which it is asleep
  asideSpeed: number; // when it makes room for the hero
  watches: readonly Pose[]; // the poses in which it can look around
  eyes: number; // how high they are
  interests(pet: Pet<Pose>, now: number): Interest[]; // what it may look at next
  notices(pet: Pet<Pose>, before: Around): Interest | null; // something that just happened
  paint(p: Painter, view: PetView<Pose>): void;
  shadow(view: PetView<Pose>): Standing | null;
  // What it does next. When nobody has watched it for a while it is `found` doing something quiet.
  next(pet: Pet<Pose>, found: boolean): { name: string; behavior: Behavior<Pose> };
}

const JUMP_MS = 420;
const AWAY_MS = 60_000; // without a frame for longer than this, nobody was watching
const STRIDE = 32; // art pixels
const LOOK_AGAIN = 200; // how often a walking pet checks that the way is still free
const TOUCH: Body = { wide: 5, deep: 3 }; // it only makes room when the hero is about to stand on it

export class Pet<Pose extends string> {
  at: Point; // where it is on the floor, or from where it jumped up
  perch: Perch | null = null;
  around: Around = { hero: { x: -99, y: -99, dir: 'down', moving: false }, sunny: false, dark: 0, music: false, lamp: false, gloomy: 0, storm: 0, room: '', clock: 0.5 };
  readonly mind: Mind;
  readonly gaze: Gaze;
  private name = '';
  private lived = -1; // when the mind was last updated
  private found = true; // nobody has seen yet what it does
  private behavior: Behavior<Pose> | null = null;
  private action: Action<Pose> | null = null;
  private since = 0; // when the action, or the step of a walk, started
  private path: Point[] | null = null;
  private lookedAt = 0;
  private walked = 0;
  private dir: Dir = 'down';
  private jumpFrom = { x: 0, y: 0, base: 0 };

  constructor(readonly kind: PetKind<Pose>, readonly random: () => number = Math.random, mind = newMind(random)) {
    this.at = kind.start;
    this.mind = new Mind(mind, random);
    this.gaze = new Gaze(random);
    this.startSomewhere();
  }

  get doing() { return this.name; }
  get placeName() { return placeAt(this.at, this.perch); }

  // Whether it could stand somewhere, not on top of the hero.
  isFree = (at: Point) => SPACE.isFree(at, this.kind.body, [this.heroBox()]);

  // A free point in an area, at random, or null.
  freeIn({ x, y, w, h }: Box): Point | null {
    for (let i = 0; i < 20; i++) {
      const at = { x: x + this.random() * w, y: y + this.random() * h };
      if (this.isFree(at)) return at;
    }
    return null;
  }

  // Call once per frame.
  update(now: number, around: Around, calm: boolean) {
    const before = this.around;
    this.around = around;
    if (calm) {
      this.perch = this.kind.asleep.perch;
      this.action = { pose: this.kind.asleep.pose, ms: Infinity };
      this.behavior = null;
      this.since = now;
      return;
    }
    const passedNow = this.lived < 0 ? 0 : Math.min(100, Math.max(0, now - this.lived));
    this.live(now);
    // Only when the hero comes to it. It doesn't mind being close where it went by itself, such as to its bowl.
    if (around.hero.moving && !this.perch && this.name !== 'aside' && this.action && 'pose' in this.action
      && Math.abs(around.hero.x - this.at.x) < TOUCH.wide && Math.abs(around.hero.y - this.at.y) < TOUCH.deep) {
      this.mind.disturb();
      this.begin('aside', this.stepAside(), now);
    }
    if (!this.behavior) this.beginNext(now);
    if (!this.behavior) return; // it couldn't do that, and tries something else in the next frame
    const action = this.action!;
    const passed = now - this.since;
    if ('walk' in action) this.walk(action, now, passedNow);
    else if ('jump' in action) {
      if (passed >= JUMP_MS) this.advance(true, now);
    } else if (passed >= action.ms || action.until?.()) this.advance(true, now);
    this.lookAround(now, before);
  }

  view(now: number): PetView<Pose> {
    const action = this.action!, passed = Math.max(0, now - this.since);
    const at = this.place();
    const still = { x: at.x, y: at.y, base: at.base, dir: this.dir, look: ahead(this.dir), time: passed, stride: 0 };
    if ('walk' in action) return { ...still, pose: 'walk', stride: this.walked / STRIDE % 1 };
    if ('jump' in action) {
      const t = Math.min(1, passed / JUMP_MS), from = this.jumpFrom;
      return {
        ...still, pose: 'jump', base: Math.max(from.base, at.base),
        x: from.x + (at.x - from.x) * t, y: from.y + (at.y - from.y) * t - Math.sin(t * Math.PI) * 9,
      };
    }
    return { ...still, pose: action.pose, look: this.kind.watches.includes(action.pose) ? this.gaze.look(now) : still.look };
  }

  // `snap` puts it on whole pixels of the screen, so that it moves smoothly.
  figure(now: number, snap: (at: number) => number): Figure {
    const view = this.view(now), at = { ...view, x: snap(view.x), y: snap(view.y) };
    return { base: view.base, shadow: this.kind.shadow(at), perched: this.perch !== null, paint: p => this.kind.paint(p, at) };
  }

  // How far away the hero is, in art pixels.
  heroDistance = () => distance(this.at, this.around.hero);

  private heroBox = (): Box => {
    const { x, y } = this.around.hero;
    return { x: x - 6, y: y - 2, w: 12, h: 4 };
  };

  private place = () => this.perch ?? { ...this.at, base: this.at.y };

  // Where its feet are in the room, also on furniture.
  spot(): Spot {
    const { x, y, base } = this.place(), deep = this.perch ? Math.max(WALL_H, base) : y;
    return { x, y: deep, z: deep - y };
  }

  // The eyes of the hero, wherever they go.
  heroSpot = (): Spot => ({ x: this.around.hero.x, y: this.around.hero.y, z: 14 });

  private lookAround(now: number, before: Around) {
    const { action, gaze, kind } = this;
    if (!action || !('pose' in action) || !kind.watches.includes(action.pose)) {
      gaze.reset(this.dir);
      return;
    }
    const { look } = action;
    if (look) {
      const name = look === 'hero' ? 'hero' : `${Math.round(look.x)} ${Math.round(look.y)}`;
      if (gaze.looksAt !== name || gaze.done(now)) gaze.turnTo({ name, weight: 1, at: look === 'hero' ? this.heroSpot : look, ms: 60_000 }, now);
    } else {
      const event = kind.notices(this, before);
      if (event) gaze.turnTo(event, now);
      else if (gaze.done(now)) gaze.pick(kind.interests(this, now), now);
    }
    const spot = this.spot();
    gaze.update(now, { ...spot, z: spot.z + kind.eyes }, this.dir);
  }

  // Nobody watched for some minutes. It isn't caught in the act: it has done something else since, and is settled again.
  wasAway(minutes: number, dark: number) {
    this.mind.away(minutes, dark);
    this.behavior = null;
    this.action = null;
    this.found = true;
    if (this.random() < 1 - Math.exp(-minutes / 40)) this.startSomewhere();
  }

  // Where it is, to put it there again after loading.
  where = () => ({ x: this.at.x, y: this.at.y, place: this.perch ? this.placeName ?? '' : '' });
  putBack(where: unknown) {
    const { x, y, place } = (where ?? {}) as { x?: unknown; y?: unknown; place?: unknown };
    if (typeof x !== 'number' || typeof y !== 'number' || !SPACE.isFree({ x, y }, this.kind.body)) return;
    this.at = { x, y };
    this.perch = typeof place === 'string' && isPlace(place) ? placeOf(place).perch ?? null : null;
  }

  // The spot in an area that this pet likes, more or less, if it is free.
  spotIn(name: string, area: Box): Point | null {
    const { own } = this.mind, near = (part: number) => Math.min(1, Math.max(0, part + (this.random() - 0.5) * 0.25));
    const spot = { x: area.x + near(own(name + 'x')) * area.w, y: area.y + near(own(name + 'y')) * area.h };
    return this.isFree(spot) ? spot : this.freeIn(area);
  }

  private startSomewhere() {
    const favorite = this.mind.favorite();
    if (!isPlace(favorite)) return;
    const usual = this.random() < 0.25 + 0.65 * this.mind.read('habitual');
    const name = usual ? favorite : PLACE_NAMES[Math.floor(this.random() * PLACE_NAMES.length)];
    const place = placeOf(name);
    this.perch = place.perch ?? null;
    this.at = (place.area && this.spotIn(name, place.area)) ?? SPACE.nearestFree(middleOf(place), this.kind.body);
  }

  private live(now: number) {
    const passed = this.lived < 0 ? 0 : now - this.lived;
    this.lived = now;
    const { hero, sunny, dark, music, gloomy, storm, room, clock } = this.around;
    if (passed > AWAY_MS) this.wasAway(passed / 60_000, dark);
    const name = this.placeName, place = name && placeOf(name);
    this.mind.live(passed > AWAY_MS ? 0 : passed / 60_000, {
      near: Math.max(0, 1 - Math.max(0, this.heroDistance() - 18) / 96), heroMoves: hero.moving ? 1 : 0, dark, sunny: sunny ? 1 : 0, gloomy, storm,
      music: music ? 1 : 0, warm: place?.warm?.(this.around) ?? 0, high: place?.high ? 1 : 0,
      asleep: this.action && 'pose' in this.action && this.kind.sleeps.includes(this.action.pose) ? 1 : 0, clock,
    }, name ?? '', room);
  }

  private beginNext(now: number) {
    const { name, behavior } = this.kind.next(this, this.found);
    this.found = false;
    this.begin(name, behavior, now);
  }

  private begin(name: string, behavior: Behavior<Pose>, now: number) {
    this.name = name;
    this.behavior = behavior;
    this.advance(true, now);
  }

  // On to the next action of the behavior, or to the next behavior.
  private advance(worked: boolean, now: number) {
    const next = this.behavior!.next(worked);
    if (next.done) {
      this.behavior = null;
      // Stands for a moment, until the next frame.
      this.action ??= { walk: this.at, speed: 1 };
      return;
    }
    const action = next.value;
    this.action = action;
    this.since = now;
    this.path = null;
    if ('jump' in action) {
      this.jumpFrom = this.place();
      if (action.jump === 'down') {
        const from = this.perch?.from ?? [this.at];
        this.at = from.find(this.isFree) ?? from[0];
        this.perch = null;
      } else {
        this.perch = action.jump;
      }
      const dx = this.place().x - this.jumpFrom.x;
      this.dir = Math.abs(dx) > 4 ? (dx < 0 ? 'left' : 'right') : this.perch ? 'up' : 'down';
    } else if ('pose' in action && action.dir) {
      this.dir = action.dir;
    }
  }

  private walk({ walk: to, speed }: { walk: Point; speed: number }, now: number, passed: number) {
    const { body } = this.kind;
    // Around the hero, who may have moved into the way.
    if (!this.path || now - this.lookedAt > LOOK_AGAIN) {
      const others = [this.heroBox()];
      this.lookedAt = now;
      if (!this.path || (this.path.length && !SPACE.isOpen(this.at, this.path[0], body, others))) this.path = SPACE.findPath(this.at, to, body, others);
    }
    if (!this.path) {
      this.advance(false, now);
      return;
    }
    const from = this.at, next = this.path[0];
    if (next && distance(from, next) > 0.01) this.dir = dirOf(next.x - from.x, next.y - from.y, this.dir);
    this.at = follow(from, this.path, speed * passed / 1000);
    this.walked += distance(from, this.at);
    if (!this.path.length) this.advance(true, now);
  }

  // Out of the way of the hero, to a side if possible.
  private *stepAside(): Behavior<Pose> {
    const { hero } = this.around, [hx, hy] = DIRS[hero.dir];
    let best: Point | null = null, most = -Infinity;
    for (let i = 0; i < 12; i++) {
      const turn = i / 12 * Math.PI * 2, x = Math.cos(turn), y = Math.sin(turn);
      const to = { x: this.at.x + x * 18, y: this.at.y + y * 14 };
      if (!this.isFree(to) || !SPACE.isOpen(this.at, to, this.kind.body)) continue;
      const score = distance(to, hero) / 18 - Math.abs(x * hx + y * hy) + this.random() * 0.3;
      if (score > most) [best, most] = [to, score];
    }
    if (best) yield { walk: best, speed: this.kind.asideSpeed };
  }
}
