import type { Standing } from '../shadows';
import type { Painter } from '../sprites';
import { Mind, newMind } from './mind/mind';
import { PLACE_NAMES, isPlace, placeAt, placeOf } from './places';
import { DIRS, DIR_NAMES, TILE, findPath, walkable, type Dir } from '../world';

// What every pet has in common: it lives in the room by itself, one behavior after another. What it can do, and how
// often, is up to its kind, such as in cat.ts, and to its mind, in mind/.

export type Tile = readonly [col: number, row: number];

// Places above the floor. A pet's feet are at (x, y), and it covers what ends above `base`. It jumps there from a tile.
export interface Perch { x: number; y: number; base: number; from: Tile[] }
// What a pet notices.
export interface Around {
  hero: { col: number; row: number; dir: Dir; moving: boolean };
  sunny: boolean; // the sun falls on the floor
  dark: number; // from 0, day, to 1, night
  music: boolean;
  lamp: boolean; // the floor lamp is on
  gloomy: number; // clouds and rain, from 0 to 1
  storm: number;
  room: string; // how the room looks
}

// One thing to do. A behavior yields them in turn, and gets back whether it worked out: a walk can fail.
export type Action<Pose> =
  | { walk: Tile; stepMs: number }
  | { jump: Perch | 'down' }
  | { pose: Pose; ms: number; look?: Dir | 'hero'; dir?: Dir; until?: () => boolean };
export type Behavior<Pose> = Generator<Action<Pose>, void, boolean>;

export interface PetView<Pose> {
  x: number; y: number; // the middle of its feet, in art pixels but not rounded
  base: number; // it covers what ends above this
  pose: Pose | 'walk' | 'jump';
  dir: Dir; // of its body
  look: Dir; // of its head
  time: number; // milliseconds in this pose
  stride: number; // how far through a walk of two tiles, from 0 to 1
}

// A pet at one moment, ready to be painted with the furniture.
export interface Figure {
  base: number;
  shadow: Standing | null; // null in the air
  perched: boolean; // on furniture, not on the floor
  paint(p: Painter): void;
}

export interface PetKind<Pose extends string> {
  start: Tile;
  asleep: { perch: Perch; pose: Pose }; // where it is for people who prefer less motion
  asideMs: number; // for each tile when it makes room for the hero
  paint(p: Painter, view: PetView<Pose>): void;
  shadow(view: PetView<Pose>): Standing | null;
  next(pet: Pet<Pose>): { name: string; behavior: Behavior<Pose> };
}

const JUMP_MS = 420;
const AWAY_MS = 60_000; // without a frame for longer than this, nobody was watching
const feetOn = ([col, row]: Tile) => ({ x: col * TILE + TILE / 2, y: row * TILE + 13, base: (row + 1) * TILE });

export class Pet<Pose extends string> {
  tile: Tile; // where it is, or from where it jumped up
  perch: Perch | null = null;
  around: Around = { hero: { col: -1, row: -1, dir: 'down', moving: false }, sunny: false, dark: 0, music: false, lamp: false, gloomy: 0, storm: 0, room: '' };
  readonly mind: Mind;
  private name = '';
  private lived = -1; // when the mind was last updated
  private behavior: Behavior<Pose> | null = null;
  private action: Action<Pose> | null = null;
  private since = 0; // when the action, or the step of a walk, started
  private path: Dir[] | null = null;
  private stepping = false;
  private steps = 0;
  private dir: Dir = 'down';
  private jumpFrom = { x: 0, y: 0, base: 0 };

  constructor(readonly kind: PetKind<Pose>, readonly random: () => number = Math.random, mind = newMind(random)) {
    this.tile = kind.start;
    this.mind = new Mind(mind, random);
    this.startSomewhere();
  }

  get doing() { return this.name; }
  get placeName() { return placeAt(this.tile, this.perch); }

  // Whether it could stand on a tile, which the hero doesn't.
  isFree = (col: number, row: number) => walkable(col, row) && !(col === this.around.hero.col && row === this.around.hero.row);

  // Call once per frame.
  update(now: number, around: Around, calm: boolean) {
    this.around = around;
    if (calm) {
      this.perch = this.kind.asleep.perch;
      this.action = { pose: this.kind.asleep.pose, ms: Infinity };
      this.behavior = null;
      this.since = now;
      return;
    }
    this.live(now);
    const { hero } = around;
    if (!this.perch && !this.stepping && this.name !== 'aside' && !(this.action && 'jump' in this.action)
      && hero.col === this.tile[0] && hero.row === this.tile[1]) {
      this.mind.feel('steppedOn');
      this.begin('aside', this.stepAside(), now);
    }
    if (!this.behavior) this.beginNext(now);
    if (!this.behavior) return; // it couldn't do that, and tries something else in the next frame
    const action = this.action!;
    const passed = now - this.since;
    if ('walk' in action) this.walk(action, now);
    else if ('jump' in action) {
      if (passed >= JUMP_MS) this.advance(true, now);
    } else if (passed >= action.ms || action.until?.()) this.advance(true, now);
  }

  view(now: number): PetView<Pose> {
    const action = this.action!, passed = Math.max(0, now - this.since);
    const at = this.perch ?? feetOn(this.tile);
    const still = { x: at.x, y: at.y, base: at.base, dir: this.dir, look: this.dir, time: passed, stride: 0 };
    if ('walk' in action) {
      const t = this.stepping ? Math.min(1, passed / action.stepMs) : 1, [dx, dy] = DIRS[this.dir];
      return { ...still, x: at.x - dx * (1 - t) * TILE, y: at.y - dy * (1 - t) * TILE, pose: 'walk', stride: (this.steps % 2 + t) / 2 % 1 };
    }
    if ('jump' in action) {
      const t = Math.min(1, passed / JUMP_MS), from = this.jumpFrom;
      return {
        ...still, pose: 'jump', base: Math.max(from.base, at.base),
        x: from.x + (at.x - from.x) * t, y: from.y + (at.y - from.y) * t - Math.sin(t * Math.PI) * 9,
      };
    }
    return { ...still, pose: action.pose, look: action.look === 'hero' ? this.towardsHero() : action.look ?? this.dir };
  }

  // `snap` puts it on whole pixels of the screen, so that it moves smoothly.
  figure(now: number, snap: (at: number) => number): Figure {
    const view = this.view(now), at = { ...view, x: snap(view.x), y: snap(view.y) };
    return { base: view.base, shadow: this.kind.shadow(at), perched: this.perch !== null, paint: p => this.kind.paint(p, at) };
  }

  // How many tiles away the hero is.
  heroDistance() {
    const { hero } = this.around;
    return Math.max(Math.abs(hero.col - this.tile[0]), Math.abs(hero.row - this.tile[1]));
  }

  private towardsHero(): Dir {
    const { x, y } = this.perch ?? feetOn(this.tile), hero = feetOn([this.around.hero.col, this.around.hero.row]);
    const dx = hero.x - x, dy = hero.y - y;
    if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
    return dy < 0 ? 'up' : 'down';
  }

  private startSomewhere() {
    const favorite = this.mind.favorite();
    if (!isPlace(favorite)) return;
    const usual = this.random() < 0.25 + 0.65 * this.mind.read('habitual');
    const name = usual ? favorite : PLACE_NAMES[Math.floor(this.random() * PLACE_NAMES.length)];
    const { perch, tiles } = placeOf(name);
    this.perch = perch ?? null;
    this.tile = perch?.from[0] ?? tiles[0];
  }

  private live(now: number) {
    const passed = this.lived < 0 ? 0 : now - this.lived;
    this.lived = now;
    const { hero, sunny, dark, music, gloomy, storm, room } = this.around;
    if (passed > AWAY_MS) this.mind.away(passed / 60_000, dark);
    const name = this.placeName, place = name && placeOf(name);
    this.mind.live(passed > AWAY_MS ? 0 : passed / 60_000, {
      near: Math.max(0, 1 - Math.max(0, this.heroDistance() - 1) / 6), heroMoves: hero.moving ? 1 : 0, dark, sunny: sunny ? 1 : 0, gloomy, storm,
      music: music ? 1 : 0, warm: place?.warm?.(this.around) ?? 0, high: place?.high ? 1 : 0,
      asleep: this.action && 'pose' in this.action && this.action.pose === this.kind.asleep.pose ? 1 : 0,
    }, name ?? '', room);
  }

  private beginNext(now: number) {
    const { name, behavior } = this.kind.next(this);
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
      this.action ??= { walk: this.tile, stepMs: 1 };
      return;
    }
    const action = next.value;
    this.action = action;
    this.since = now;
    this.path = null;
    this.stepping = false;
    if ('jump' in action) {
      this.jumpFrom = this.perch ?? feetOn(this.tile);
      if (action.jump === 'down') {
        const from = this.perch?.from ?? [this.tile];
        this.tile = from.find(([c, r]) => this.isFree(c, r)) ?? from[0];
        this.perch = null;
      } else {
        this.perch = action.jump;
      }
      const dx = (this.perch ?? feetOn(this.tile)).x - this.jumpFrom.x;
      this.dir = Math.abs(dx) > 4 ? (dx < 0 ? 'left' : 'right') : this.perch ? 'up' : 'down';
    } else if ('pose' in action && action.dir) {
      this.dir = action.dir;
    }
  }

  private walk({ walk: [col, row], stepMs }: { walk: Tile; stepMs: number }, now: number) {
    if (this.stepping) {
      if (now - this.since < stepMs) return;
      now = Math.max(this.since + stepMs, now - 34); // the leftover time goes into the next step
      this.stepping = false;
    }
    if (this.tile[0] === col && this.tile[1] === row) {
      this.advance(true, now);
      return;
    }
    // Around the hero, who may have moved since the last step.
    const next = this.path?.[0];
    if (!next || !this.isFree(this.tile[0] + DIRS[next][0], this.tile[1] + DIRS[next][1])) {
      this.path = findPath(...this.tile, (c, r) => c === col && r === row, this.isFree);
    }
    const dir = this.path?.shift();
    if (!dir) {
      this.advance(false, now);
      return;
    }
    this.dir = dir;
    this.tile = [this.tile[0] + DIRS[dir][0], this.tile[1] + DIRS[dir][1]];
    this.since = now;
    this.stepping = true;
    this.steps++;
  }

  // Out of the way of the hero, to a side if possible.
  private *stepAside(): Behavior<Pose> {
    const ahead = this.around.hero.dir;
    const free = DIR_NAMES.filter(d => this.isFree(this.tile[0] + DIRS[d][0], this.tile[1] + DIRS[d][1]));
    const back = { up: 'down', down: 'up', left: 'right', right: 'left' }[ahead];
    const dir = free.find(d => d !== ahead && d !== back) ?? free.find(d => d === ahead) ?? free[0];
    if (dir) yield { walk: [this.tile[0] + DIRS[dir][0], this.tile[1] + DIRS[dir][1]], stepMs: this.kind.asideMs };
  }
}
