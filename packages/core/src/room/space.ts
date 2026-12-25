// Open space: a place is any point on the floor, in art pixels but not rounded. Bodies stand on it with the middle of
// their feet at a point, and boxes stand in the way. Nothing here knows what they are.
export interface Point { x: number; y: number }
export interface Box { x: number; y: number; w: number; h: number }
export interface Body { wide: number; deep: number } // from the middle of the feet to each side, and to the front and back

export type Dir = 'up' | 'down' | 'left' | 'right';
export const DIRS: Record<Dir, readonly [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const isIn = ({ x, y }: Point, box: Box) => x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;
const limit = (value: number, from: number, to: number) => Math.min(to, Math.max(from, value));

// The picture for a movement in any direction. It doesn't flicker between two when both would do.
export function dirOf(dx: number, dy: number, before: Dir): Dir {
  const [bx, by] = DIRS[before], along = dx * bx + dy * by;
  if (along > 0 && along >= 0.7 * Math.abs(dx * by + dy * bx)) return before;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'up' : 'down';
}

// Moves a point along a path, and takes the points that it reaches off the path.
export function follow(at: Point, path: Point[], far: number): Point {
  while (path.length) {
    const next = path[0], left = distance(at, next);
    if (left > far) return { x: at.x + (next.x - at.x) * far / left, y: at.y + (next.y - at.y) * far / left };
    far -= left;
    at = { x: next.x, y: next.y };
    path.shift();
  }
  return at;
}

export class Space {
  constructor(readonly floor: Box, readonly solids: readonly Box[]) {}

  isFree = (at: Point, body: Body, others: readonly Box[] = []) =>
    this.inside(at, body) && !this.around(body, others).some(box => within(at, box));

  // As far as possible by (dx, dy), sliding along what is in the way.
  move(at: Point, dx: number, dy: number, body: Body): Point {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    for (let i = 0; i < steps; i++) {
      const x = { x: at.x + dx / steps, y: at.y };
      if (this.isFree(x, body)) at = x;
      const y = { x: at.x, y: at.y + dy / steps };
      if (this.isFree(y, body)) at = y;
    }
    return at;
  }

  nearestFree(at: Point, body: Body, others: readonly Box[] = []): Point {
    const { x, y, w, h } = this.floor;
    const start = { x: limit(at.x, x + body.wide, x + w - body.wide), y: limit(at.y, y + body.deep, y + h - body.deep) };
    for (let far = 0; far < w + h; far++) for (let i = 0; i < 24; i++) {
      const turn = i / 24 * Math.PI * 2, spot = { x: start.x + Math.cos(turn) * far, y: start.y + Math.sin(turn) * far };
      if (this.isFree(spot, body, others)) return spot;
    }
    return start;
  }

  // The shortest way to a point, as the corners to go by and the point itself, or null if there is none.
  findPath(from: Point, to: Point, body: Body, others: readonly Box[] = []): Point[] | null {
    // What it already stands in doesn't hold it back.
    const boxes = this.around(body, others).filter(box => !within(from, box));
    if (!this.inside(to, body) || boxes.some(box => within(to, box))) return null;
    const isOpen = (a: Point, b: Point) => !boxes.some(box => crosses(a, b, box));
    const nodes = [from, to, ...boxes.flatMap(({ x, y, w, h }) => [{ x, y }, { x: x + w, y }, { x, y: y + h }, { x: x + w, y: y + h }])
      .filter(p => this.inside(p, body) && !boxes.some(box => within(p, box)))];
    const best = nodes.map(() => Infinity), before = nodes.map(() => -1), done = nodes.map(() => false);
    best[0] = 0;
    for (;;) {
      let at = -1;
      best.forEach((far, i) => { if (!done[i] && far < Infinity && (at < 0 || far + distance(nodes[i], to) < best[at] + distance(nodes[at], to))) at = i; });
      if (at < 0) return null;
      if (at === 1) break;
      done[at] = true;
      nodes.forEach((node, i) => {
        const far = best[at] + distance(nodes[at], node);
        if (!done[i] && far < best[i] && isOpen(nodes[at], node)) [best[i], before[i]] = [far, at];
      });
    }
    const path: Point[] = [];
    for (let i = 1; i > 0; i = before[i]) path.unshift(nodes[i]);
    return path;
  }

  isOpen = (from: Point, to: Point, body: Body, others: readonly Box[] = []) =>
    !this.around(body, others).some(box => !within(from, box) && crosses(from, to, box));

  private inside({ x, y }: Point, { wide, deep }: Body) {
    const { floor } = this;
    return x >= floor.x + wide && x <= floor.x + floor.w - wide && y >= floor.y + deep && y <= floor.y + floor.h - deep;
  }

  // Where the middle of a body can't be. Its edges are free.
  private around = ({ wide, deep }: Body, others: readonly Box[]): Box[] =>
    [...this.solids, ...others].map(({ x, y, w, h }) => ({ x: x - wide, y: y - deep, w: w + wide * 2, h: h + deep * 2 }));
}

const NEARLY = 1e-6;
const within = ({ x, y }: Point, box: Box) =>
  x > box.x + NEARLY && x < box.x + box.w - NEARLY && y > box.y + NEARLY && y < box.y + box.h - NEARLY;

// Whether the line from a to b goes through the inside of a box.
function crosses(a: Point, b: Point, box: Box): boolean {
  let enter = 0, leave = 1;
  for (const [from, by, low, high] of [[a.x, b.x - a.x, box.x, box.x + box.w], [a.y, b.y - a.y, box.y, box.y + box.h]]) {
    if (Math.abs(by) < NEARLY) {
      if (from <= low + NEARLY || from >= high - NEARLY) return false;
      continue;
    }
    const first = (low - from) / by, second = (high - from) / by;
    enter = Math.max(enter, Math.min(first, second));
    leave = Math.min(leave, Math.max(first, second));
  }
  return leave - enter > NEARLY;
}
