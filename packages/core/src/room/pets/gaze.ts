import type { Dir, Point } from '../space';

// Where a pet looks. This goes on by itself while the pet sits or lies somewhere: its eyes jump to something, its head
// follows, and after a while something else is more interesting. What interests it is up to its kind.

// A point in the room: (x, y) is on the floor, and z is how high above it. The wall is at y = 48, and outside is behind it.
export interface Spot extends Point { z: number }
export interface Interest {
  name: string;
  weight: number;
  at: Spot | (() => Spot) | null; // null for nothing: it only rests its eyes
  ms: number; // about how long
}

export interface Look {
  turn: number; // of the head, in 16 steps: 0 is towards us, 4 to the right, 8 away from us, 12 to the left
  tilt: -1 | 0 | 1; // down, level, up
  eyes: -1 | 0 | 1; // how far they are turned further than the head: 1 is one step more
  lids: 0 | 1 | 2; // open, half shut, shut
}
export const TURNS = 16;
export const TURN_OF: Record<Dir, number> = { down: 0, right: 4, up: 8, left: 12 };
export const ahead = (dir: Dir): Look => ({ turn: TURN_OF[dir], tilt: 0, eyes: 0, lids: 0 });

const FARTHEST = 6; // how many steps a head can turn away from the body
const STEP_MS = 75; // for the head to turn by one step
const BLINK_MS = 140;

// From -8 to 8.
const wrap = (turn: number) => ((turn + TURNS / 2) % TURNS + TURNS) % TURNS - TURNS / 2;

export class Gaze {
  looksAt = ''; // the name of what it looks at
  private at: Interest['at'] = null;
  private until = 0;
  private head = 0; // where the head is, in steps from the body
  private goal = 0; // where it turns to
  private tilt: Look['tilt'] = 0;
  private eyes: Look['eyes'] = 0;
  private follows = 0; // when the head may start to follow the eyes
  private stepped = 0;
  private facing = 0;
  private blinkAt = 0;
  private blinkFor = BLINK_MS;

  constructor(private readonly random: () => number) {}

  // Looks at something now, until something else is more interesting.
  turnTo({ name, at, ms }: Interest, now: number) {
    this.looksAt = name;
    this.at = at;
    this.until = now + ms * (0.4 + 1.6 * this.random() ** 2);
    this.follows = now + 120 + 380 * this.random();
  }

  done = (now: number) => now >= this.until;

  // One of some interests, by their weights. What it has just looked at is less interesting.
  pick(interests: readonly Interest[], now: number) {
    const weights = interests.map(({ name, weight }) => Math.max(0, weight) * (name === this.looksAt ? 0.3 : 1));
    let left = this.random() * weights.reduce((a, b) => a + b, 0);
    const chosen = interests[weights.findIndex(weight => (left -= weight) < 0)];
    if (chosen) this.turnTo(chosen, now);
  }

  // Straight ahead, such as while it walks.
  reset(dir: Dir) {
    this.facing = TURN_OF[dir];
    this.head = this.goal = this.eyes = this.tilt = 0;
    this.at = null;
    this.looksAt = '';
    this.until = 0;
  }

  // Once per frame, with where its eyes are and which way its body faces.
  update(now: number, from: Spot, dir: Dir) {
    if (TURN_OF[dir] !== this.facing) {
      // The body turned, and the head stays where it was if it can.
      this.head = this.goal = limit(wrap(Math.round(this.head) + this.facing - TURN_OF[dir]));
      this.facing = TURN_OF[dir];
    }
    if (now > this.blinkAt + this.blinkFor) {
      this.blinkAt = now + 2500 + 7000 * this.random();
      this.blinkFor = BLINK_MS;
    }
    let wanted = this.head;
    const at = typeof this.at === 'function' ? this.at() : this.at;
    if (at) {
      const dx = at.x - from.x, dy = at.y - from.y;
      wanted = wrap(Math.atan2(dx, dy) / (2 * Math.PI) * TURNS - this.facing);
      // Right behind it, either side will do, so it stays on the one where it is.
      if (Math.abs(wanted) > 6.5 && wanted * this.head < 0) wanted = -wanted;
      wanted = limit(wanted);
      const slope = Math.atan2(at.z - from.z, Math.hypot(dx, dy)) * 180 / Math.PI;
      if (Math.abs(slope) > 19) this.tilt = slope > 0 ? 1 : -1;
      else if (Math.abs(slope) < 14) this.tilt = 0;
    } else {
      this.tilt = 0;
    }
    // A small way it looks with its eyes only.
    if (Math.abs(wanted - this.goal) > 0.8 && now >= this.follows) this.goal = Math.round(wanted);
    if (this.head === this.goal) this.stepped = now;
    else if (now - this.stepped >= STEP_MS) {
      this.head += Math.sign(this.goal - this.head);
      this.stepped = now;
    }
    const more = wanted - this.head;
    this.eyes = more > 0.6 ? 1 : more < -0.6 ? -1 : 0;
  }

  // Slowly, as cats do at who they trust.
  blinkSlowly(now: number) {
    this.blinkAt = now + 900;
    this.blinkFor = 1300;
  }

  look(now: number): Look {
    const blinks = now >= this.blinkAt && now < this.blinkAt + this.blinkFor;
    const slow = blinks && this.blinkFor > BLINK_MS && (now < this.blinkAt + 250 || now > this.blinkAt + this.blinkFor - 250);
    const resting = !this.at && this.looksAt !== '';
    return {
      turn: (this.head + this.facing + TURNS) % TURNS, tilt: this.tilt, eyes: this.eyes,
      lids: slow ? 1 : blinks || (resting && this.looksAt === 'doze') ? 2 : resting ? 1 : 0,
    };
  }
}

const limit = (turn: number) => Math.min(FARTHEST, Math.max(-FARTHEST, turn));
