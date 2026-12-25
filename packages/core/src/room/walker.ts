import type { Page, View } from '../pages';
import { WALK_FRAMES } from './sprites';
import { DIRS, ROOMS, TILE, dirTo, findPath, roomAt, thingAt, walkable, type Dir, type Thing } from './world';

const STEP_MS = 200;

// The hero at one moment: x and y are the top left of their tile, in art pixels but not rounded.
export interface HeroView { x: number; y: number; dir: Dir; frame: number; moving: boolean }

// Moves the hero. Each app turns its own input (keys, taps, gestures) into these calls.
export class Walker {
  col = 0;
  row = 0;
  dir: Dir = 'down';
  private room: Page = 'home';
  private heading: Page | null = null; // the room goTo is walking to
  private path: Dir[] = [];
  private target: Thing | null = null;
  private held: Dir[] = [];
  private steering: Dir[] = [];
  private stepStart: number | null = null;
  private steps = 0;

  constructor(page: Page = 'home') {
    this.place(page);
  }

  // The page to show: the room the hero is in, or is being sent to.
  get page(): Page {
    return this.heading ?? this.room;
  }

  // Put the hero in a room at once.
  place(page: Page) {
    this.forget();
    [this.col, this.row] = ROOMS.find(r => r.page === page)!.spot;
    this.room = page;
    this.dir = 'down';
    this.stepStart = null;
  }

  // Walk to a room.
  goTo(page: Page) {
    const [c, r] = ROOMS.find(room => room.page === page)!.spot;
    this.forget();
    this.path = findPath(this.col, this.row, (pc, pr) => pc === c && pr === r) ?? [];
    this.heading = page;
  }

  // Walk to a tile, or up to the furniture on it.
  tapTile(c: number, r: number) {
    const thing = thingAt(c, r, true);
    const path = findPath(this.col, this.row,
      thing ? (pc, pr) => dirTo(pc, pr, thing) !== undefined : (pc, pr) => pc === c && pr === r);
    if (!path) return;
    this.forget();
    this.path = path;
    this.target = thing ?? null;
  }

  // A direction key.
  press(dir: Dir) {
    const held = this.held.filter(d => d !== dir);
    this.forget();
    this.held = [...held, dir];
  }

  release(dir: Dir) {
    this.held = this.held.filter(d => d !== dir);
  }

  // Keep walking towards a point this far from the hero, such as a finger held on the screen.
  steer(dx: number, dy: number) {
    this.forget();
    if (Math.hypot(dx, dy) < TILE * 0.6) return;
    const x: Dir = dx < 0 ? 'left' : 'right', y: Dir = dy < 0 ? 'up' : 'down';
    this.steering = Math.abs(dx) > Math.abs(dy) ? [x] : [y];
    // Slide along furniture and walls when the point is clearly to that side too.
    if (Math.min(Math.abs(dx), Math.abs(dy)) > TILE) this.steering.push(this.steering[0] === x ? y : x);
  }

  // Let go of all keys and of steering; a walk that was started goes on.
  letGo() {
    this.held = [];
    this.steering = [];
  }

  // What the object in front of the hero opens.
  facing(): View | null {
    if (this.stepStart !== null) return null;
    return thingAt(this.col + DIRS[this.dir][0], this.row + DIRS[this.dir][1])?.opens ?? null;
  }

  // Call once per frame. Returns what to open when the hero arrives at a tapped object.
  update(now: number): View | null {
    if (this.stepStart !== null) {
      if (now - this.stepStart < STEP_MS) return null;
      // Carry the leftover time into the next step, so that walking is smooth.
      now = Math.max(this.stepStart + STEP_MS, now - 34);
      this.stepStart = null;
    }
    const next = this.held[this.held.length - 1]
      ?? this.steering.find(d => this.isFree(d)) ?? this.steering[0]
      ?? this.path.shift();
    if (next) {
      this.step(next, now);
    } else {
      const thing = this.target;
      this.target = null;
      this.heading = null;
      if (thing) {
        this.dir = dirTo(this.col, this.row, thing) ?? this.dir;
        return thing.opens ?? null;
      }
    }
    return null;
  }

  view(now: number): HeroView {
    const t = this.stepStart === null ? 1 : Math.min(1, Math.max(0, (now - this.stepStart) / STEP_MS));
    const [dx, dy] = DIRS[this.dir];
    return {
      x: (this.col - dx * (1 - t)) * TILE,
      y: (this.row - dy * (1 - t)) * TILE,
      dir: this.dir,
      // Two tiles make one full walk, so each tile is a step with the other leg.
      frame: t < 1 ? 1 + Math.floor((this.steps % 2 + t) / 2 * WALK_FRAMES) : 0,
      moving: this.stepStart !== null,
    };
  }

  private forget() {
    this.held = [];
    this.steering = [];
    this.path = [];
    this.target = null;
    this.heading = null;
  }

  private isFree(dir: Dir) {
    return walkable(this.col + DIRS[dir][0], this.row + DIRS[dir][1]);
  }

  private step(dir: Dir, now: number) {
    this.dir = dir;
    if (!this.isFree(dir)) return;
    this.col += DIRS[dir][0];
    this.row += DIRS[dir][1];
    this.room = roomAt(this.col)?.page ?? this.room; // a doorway still belongs to the room you left
    this.stepStart = now;
    this.steps++;
  }
}
