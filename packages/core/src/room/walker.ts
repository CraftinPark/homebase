import type { Use } from '../pages';
import { WALK_FRAMES } from './hero';
import { DIRS, dirOf, distance, follow, type Body, type Dir, type Point } from './space';
import { SPACE, START, THINGS, thingAt, type Thing } from './world';

const SPEED = 73; // art pixels in a second
const STRIDE = 32; // art pixels for one full walk of two steps
const HERO: Body = { wide: 6, deep: 2 };
const REACH = 5; // how far from something the hero can still use it
const CORNER = 7; // walking into a corner by less than this goes around it
const LONGEST_FRAME = 100; // after a pause the hero goes on from where they were

// The hero at one moment. (x, y) is the middle of their feet, not rounded.
export interface HeroView { x: number; y: number; dir: Dir; frame: number; moving: boolean }

// Moves the hero. Each app turns its own input (keys, taps, gestures) into these calls.
export class Walker {
  at: Point = START;
  dir: Dir = 'down';
  moving = false;
  private path: Point[] = [];
  private target: Thing | null = null;
  private held: Dir[] = [];
  private steering: Point | null = null; // the direction, 1 long
  private walked = 0;
  private last: number | null = null;

  // Walk to a point, or up to the furniture there.
  tap(point: Point) {
    const thing = thingAt(point);
    const path = thing ? pathTo(thing, this.at, point) : SPACE.findPath(this.at, SPACE.nearestFree(point, HERO), HERO);
    if (!path) return;
    this.forget();
    this.path = path;
    this.target = thing ?? null;
  }

  // A direction key. Two at once walk diagonally.
  press(dir: Dir) {
    const held = this.held.filter(d => d !== dir);
    this.forget();
    this.held = [...held, dir];
  }

  release(dir: Dir) {
    this.held = this.held.filter(d => d !== dir);
  }

  // Keep walking towards a point this far from the hero's feet, such as a finger held on the screen.
  steer(dx: number, dy: number) {
    this.forget();
    const far = Math.hypot(dx, dy);
    // It starts a little later than it stops, so that the hero doesn't tremble at the point.
    if (far > (this.moving ? 2 : 6)) this.steering = { x: dx / far, y: dy / far };
  }

  // Let go of all keys and of steering; a walk that was started goes on.
  letGo() {
    this.held = [];
    this.steering = null;
  }

  // Stand still at once, such as when the room is left.
  stop() {
    this.forget();
    this.moving = false;
    this.last = null;
  }

  // What the object in front of the hero opens.
  facing(): Use | null {
    if (this.moving) return null;
    const [dx, dy] = DIRS[this.dir], { x, y } = this.at;
    let best: Use | null = null, least = Infinity;
    for (const { use, opens } of THINGS) {
      if (!opens) continue;
      const right = Math.max(use.x - x, 0, x - (use.x + use.w)), down = Math.max(use.y - y, 0, y - (use.y + use.h));
      const ahead = dx ? right - HERO.wide : down - HERO.deep, aside = dx ? down : right;
      const isAhead = dx ? (use.x + use.w / 2 - x) * dx > 0 : (use.y + use.h / 2 - y) * dy > 0;
      if (isAhead && ahead <= REACH && aside < HERO.wide && aside * 10 + ahead < least) [best, least] = [opens, aside * 10 + ahead];
    }
    return best;
  }

  // Call once per frame. Returns what to open when the hero arrives at a tapped object.
  update(now: number): Use | null {
    const passed = this.last === null ? 0 : Math.min(LONGEST_FRAME, Math.max(0, now - this.last));
    this.last = now;
    const far = SPEED * passed / 1000, from = this.at;
    const towards = this.pushed();
    if (towards) {
      this.dir = dirOf(towards.x, towards.y, this.dir);
      this.at = SPACE.move(from, towards.x * far, towards.y * far, HERO);
      if (distance(from, this.at) < far * 0.1) this.at = aroundCorner(from, towards, far);
    } else if (this.path.length) {
      const [next] = this.path;
      this.dir = dirOf(next.x - from.x, next.y - from.y, this.dir);
      this.at = follow(from, this.path, far);
    }
    const walked = distance(from, this.at);
    this.walked = towards || this.path.length || walked ? this.walked + walked : 0;
    if (passed) this.moving = walked > 0;
    if (!towards && !this.path.length && this.target) {
      const thing = this.target;
      this.target = null;
      this.moving = false;
      this.dir = facingTo(this.at, thing);
      return thing.opens ?? null;
    }
    return null;
  }

  view(): HeroView {
    return { ...this.at, dir: this.dir, frame: this.moving ? 1 + Math.floor(this.walked / STRIDE % 1 * WALK_FRAMES) : 0, moving: this.moving };
  }

  // The direction of the keys or the finger, 1 long.
  private pushed(): Point | null {
    if (this.steering) return this.steering;
    // Of two opposite keys, the last one counts.
    const last = (a: Dir, b: Dir) => Math.sign(this.held.indexOf(b) - this.held.indexOf(a));
    const x = last('left', 'right'), y = last('up', 'down'), long = Math.hypot(x, y);
    return long ? { x: x / long, y: y / long } : null;
  }

  private forget() {
    this.held = [];
    this.steering = null;
    this.path = [];
    this.target = null;
  }
}

// Straight into the end of something: a little to the side, if the way is free there.
function aroundCorner(at: Point, { x, y }: Point, far: number): Point {
  if (Math.abs(x) > 0.2 && Math.abs(y) > 0.2) return at;
  for (let aside = 1; aside <= CORNER; aside++) for (const side of [-1, 1]) {
    const by = { x: at.x - Math.sign(Math.round(y)) * side * aside, y: at.y + Math.sign(Math.round(x)) * side * aside };
    if (!SPACE.isFree(by, HERO) || !SPACE.isFree({ x: by.x + x * 2, y: by.y + y * 2 }, HERO)) continue;
    const part = Math.min(1, far / aside);
    return SPACE.move(at, (by.x - at.x) * part, (by.y - at.y) * part, HERO);
  }
  return at;
}

// The shortest way to stand next to something, near where it was tapped if possible.
function pathTo({ use, solid }: Thing, from: Point, tapped: Point): Point[] | null {
  const box = solid[0] ?? use, gap = 1;
  const inside = (value: number, start: number, size: number) => Math.min(start + size - Math.min(4, size / 2), Math.max(start + Math.min(4, size / 2), value));
  const ways = [from, tapped].flatMap(p => {
    const x = inside(p.x, use.x, use.w), y = inside(p.y, use.y, use.h);
    return [
      { x, y: box.y + box.h + HERO.deep + gap }, { x, y: box.y - HERO.deep - gap },
      { x: box.x - HERO.wide - gap, y }, { x: box.x + box.w + HERO.wide + gap, y },
    ];
  }).filter(spot => SPACE.isFree(spot, HERO)).flatMap(spot => {
    const path = SPACE.findPath(from, spot, HERO);
    if (!path) return [];
    const long = path.reduce((sum, p, i) => sum + distance(p, path[i - 1] ?? from), 0);
    return [{ path, cost: long + 0.8 * distance(spot, tapped) }];
  });
  return ways.length ? ways.reduce((a, b) => (b.cost < a.cost ? b : a)).path : null;
}

function facingTo({ x, y }: Point, { use, solid }: Thing): Dir {
  const box = solid[0] ?? use;
  if (y >= box.y + box.h) return 'up';
  if (y <= box.y) return 'down';
  return x < box.x + box.w / 2 ? 'right' : 'left';
}
