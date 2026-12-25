import type { Page } from '../pages';
import { DIRS, TILE, dirTo, findPath, thingAt, walkable, type Dir, type Thing } from './map';

const STEP_MS = 170;

// The hero as painted at one moment: x and y are the top left pixel of their tile.
export interface HeroView { x: number; y: number; dir: Dir; frame: number; moving: boolean }

// Moves the hero. Each app turns its own input (keys, taps, gestures) into tapTile, press and release.
export class Walker {
  col = 7;
  row = 7;
  dir: Dir = 'down';
  private path: Dir[] = [];
  private target: Thing | null = null;
  private held: Dir[] = [];
  private stepStart: number | null = null;
  private steps = 0;

  // Walk to a tile, or up to the furniture on it.
  tapTile(c: number, r: number) {
    const thing = thingAt(c, r, true);
    const path = findPath(this.col, this.row,
      thing ? (pc, pr) => dirTo(pc, pr, thing) !== undefined : (pc, pr) => pc === c && pr === r);
    if (!path) return;
    this.path = path;
    this.target = thing ?? null;
  }

  press(dir: Dir) {
    this.path = [];
    this.target = null;
    if (!this.held.includes(dir)) this.held.push(dir);
  }

  release(dir: Dir) {
    this.held = this.held.filter(d => d !== dir);
  }

  // Forget all input, such as when the app loses focus or the page is left.
  stop() {
    this.held = [];
    this.path = [];
    this.target = null;
    this.stepStart = null;
  }

  // The page of the furniture the hero is standing in front of.
  facing(): Page | null {
    if (this.stepStart !== null) return null;
    const [dx, dy] = DIRS[this.dir];
    return thingAt(this.col + dx, this.row + dy)?.opens ?? null;
  }

  // Call once per frame. Returns a page to open when the hero arrives at tapped furniture.
  update(now: number): Page | null {
    if (this.stepStart !== null) {
      if (now - this.stepStart < STEP_MS) return null;
      // Carry the leftover time into the next step, so that walking is smooth.
      now = Math.max(this.stepStart + STEP_MS, now - 34);
      this.stepStart = null;
    }
    const next = this.held[this.held.length - 1] ?? this.path.shift();
    if (next) {
      this.step(next, now);
    } else if (this.target) {
      const thing = this.target;
      this.target = null;
      this.dir = dirTo(this.col, this.row, thing) ?? this.dir;
      return thing.opens ?? null;
    }
    return null;
  }

  view(now: number): HeroView {
    const t = this.stepStart === null ? 1 : Math.min(1, Math.max(0, (now - this.stepStart) / STEP_MS));
    const [dx, dy] = DIRS[this.dir];
    return {
      x: Math.round((this.col - dx * (1 - t)) * TILE),
      y: Math.round((this.row - dy * (1 - t)) * TILE),
      dir: this.dir,
      frame: t < 0.6 ? 1 + 2 * (this.steps % 2) : 0,
      moving: this.stepStart !== null,
    };
  }

  private step(dir: Dir, now: number) {
    this.dir = dir;
    const [dx, dy] = DIRS[dir];
    if (!walkable(this.col + dx, this.row + dy)) return;
    this.col += dx;
    this.row += dy;
    this.stepStart = now;
    this.steps++;
  }
}
