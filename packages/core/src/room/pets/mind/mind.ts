import { EVENTS, FEELINGS, FEELING_NAMES, type Event, type Feeling } from './feelings';
import { NEEDS, NEED_NAMES, type Need } from './needs';
import { add, clamp, hash, prepare, soften, type Sum, type Term } from './terms';
import { quirksOf } from './quirks';
import { bornWith, type Trait } from './traits';
import type { Inner, Senses, Variable } from './variables';

// The mind of any pet: who it is, what it needs and feels, and what it remembers. It knows nothing about walking or
// drawing, and it is plain data, so that an app can save it. How the parts fit together is in README.md.

interface PlaceMemory { bond: number; stale: number } // how attached it is, and how much it has had of it lately
interface HabitMemory { liking: number; stale: number }
export interface MindState {
  seed: number;
  traits: Record<Trait, number>;
  needs: Record<Need, number>;
  feelings: Record<Feeling, number>;
  trust: number;
  pestered: number;
  whim: number;
  novelty: number;
  aloneFor: number; // minutes
  age: number; // minutes
  room: string; // what the room looked like last
  places: Record<string, PlaceMemory>;
  habits: Record<string, HabitMemory>;
}

export interface Option {
  activity: string;
  place?: string;
  wish: readonly Term<Variable>[];
  suits?: number; // how well it suits it here and now
  vital?: boolean; // the body needs it, so no quirks
  idle?: boolean; // it never has enough of this
}

const NOTHING: Senses = { near: 0, heroMoves: 0, dark: 0, sunny: 0, gloomy: 0, storm: 0, music: 0, warm: 0, high: 0, asleep: 0, clock: 0 };
const TICK = 1 / 20; // minutes
const SLOW = 2.5; // how much longer feelings last than what feelings.ts says, which is easier to compare
const LONGEST_AWAY = 36 * 60;

export function newMind(random: () => number): MindState {
  const some = (from: number, to: number) => from + random() * (to - from);
  return {
    seed: Math.floor(random() * 2 ** 31), traits: bornWith(random),
    needs: { hunger: some(0.1, 0.6), thirst: some(0.1, 0.6), fatigue: some(0.1, 0.6), itch: some(0, 0.6), chill: some(0, 0.5), energy: some(0.2, 0.8) },
    feelings: Object.fromEntries(FEELING_NAMES.map(name => [name, some(0.1, 0.4)])) as Record<Feeling, number>,
    trust: some(0.2, 0.5), pestered: 0, whim: random(), novelty: 1, aloneFor: 0, age: 0, room: '', places: {}, habits: {},
  };
}

// A saved mind. What it lacks, such as a feeling that was added since, starts as in a new one.
export function recallMind(saved: unknown, random: () => number): MindState {
  const fresh = newMind(random) as unknown as Record<string, unknown>;
  const fill = (into: Record<string, unknown>, from: unknown) => {
    if (typeof from !== 'object' || !from) return into;
    for (const [key, value] of Object.entries(into)) {
      const old = (from as Record<string, unknown>)[key];
      if (typeof value === 'number' ? Number.isFinite(old) : typeof value === 'string' && typeof old === 'string') into[key] = old;
      else if (typeof value === 'object' && key !== 'places' && key !== 'habits') fill(value as Record<string, unknown>, old);
    }
    return into;
  };
  const mind = fill(fresh, saved) as unknown as MindState;
  for (const key of ['places', 'habits'] as const) {
    for (const [name, memory] of Object.entries((saved as Partial<MindState> | null)?.[key] ?? {})) {
      if (memory && Object.values(memory).every(Number.isFinite)) (mind[key] as Record<string, unknown>)[name] = memory;
    }
  }
  return mind;
}

export class Mind {
  private senses = NOTHING;
  private place = '';
  private stillFor = 0;
  private left = 0; // minutes that didn't fill a tick yet

  constructor(readonly state: MindState, private readonly random: () => number = Math.random) {}

  read = (variable: Variable): number => {
    const { traits, needs, feelings } = this.state;
    return (traits as Partial<Record<Variable, number>>)[variable] ?? (needs as Partial<Record<Variable, number>>)[variable]
      ?? (feelings as Partial<Record<Variable, number>>)[variable] ?? (this.senses as Partial<Record<Variable, number>>)[variable] ?? this.inner(variable as Inner);
  };

  private inner(variable: Inner): number {
    const { trust, pestered, whim, novelty, aloneFor, age, seed } = this.state;
    const wave = (name: string, from: number, to: number) => Math.sin(Math.PI * 2 * (age / (from + (to - from) * hash(seed, name)) + hash(seed, name + 'at')));
    switch (variable) {
      case 'trust': return trust;
      case 'pestered': return pestered;
      case 'alone': return 1 - Math.exp(-aloneFor / 60);
      case 'still': return 1 - Math.exp(-this.stillFor / 45);
      case 'homely': return this.bondWith(this.place);
      case 'novelty': return novelty;
      case 'whim': return whim;
      case 'tide': return 0.5 + 0.3 * wave('tide', 50, 160) + 0.2 * wave('undertow', 200, 600);
      case 'moonphase': return 0.5 + 0.5 * wave('moon', 1100, 1800);
      case 'lively': {
        // Every pet has its own time between two spells. They are longest around dawn and dusk, and short at night.
        const hour = this.senses.clock * 24, around = (at: number) => Math.max(0, 1 - Math.abs(hour - at) / 2.5);
        const long = 0.15 + 0.17 * Math.max(around(7), around(19)) - (hour < 5 || hour > 23 ? 0.06 : 0);
        const every = 90 + 60 * hash(seed, 'spells'), at = (age / every + hash(seed, 'spells at') + 0.12 * wave('spell', 300, 700) + 1) % 1;
        return clamp(Math.min(at, long - at) / 0.02);
      }
      case 'myHour': {
        const apart = Math.abs(this.senses.clock - this.own('hour')) * 24;
        return Math.max(0, 1 - Math.min(apart, 24 - apart) / 2);
      }
    }
  }

  bondWith = (place: string) => this.state.places[place]?.bond ?? 0;

  // A number from 0 to 1 that only this pet has, for anything it can have its own way with.
  own = (about: string) => hash(this.state.seed, about);

  private sums = new Map<string, Sum<Variable>>();
  private sum(terms: readonly Term<Variable>[], about: string, quirks = 0, steady = false, read = this.read) {
    let sum = this.sums.get(about);
    if (!sum) {
      const { seed } = this.state;
      this.sums.set(about, sum = [...prepare(terms, seed, about, steady), ...prepare(quirksOf(seed, about, quirks), seed, about, true)]);
    }
    return add(sum, read);
  }

  // Something happened.
  feel(event: Event) {
    const changes = Object.entries(EVENTS[event]) as [Feeling | 'trust', readonly Term<Variable>[]][];
    const amounts = changes.map(([name, terms]) => [name, this.sum(terms, `${event} ${name}`)] as const);
    for (const [name, by] of amounts) {
      if (name === 'trust') this.state.trust = clamp(this.state.trust + by);
      else this.state.feelings[name] = clamp(this.state.feelings[name] + by);
    }
  }

  // The hero made it move. Once is nothing much, but it adds up.
  disturb() {
    this.feel('steppedOn');
    this.state.pestered += 0.2 * (1 - this.state.pestered);
  }

  relieve(need: Need, by: number) { this.state.needs[need] = clamp(this.state.needs[need] - by); }

  // Lives on for some time, at a place, or '' for none in particular.
  live(minutes: number, senses: Senses, place: string, room: string) {
    const { state } = this;
    if (senses.storm > 0.6 && this.senses.storm <= 0.6) this.feel('thunder');
    if (senses.music && !this.senses.music) this.feel('musicStarts');
    if (senses.near > 0.8 && state.aloneFor > 25) this.feel('reunited');
    if (state.room !== room) {
      if (state.room) this.feel('newThings');
      state.novelty = Math.max(state.novelty, 0.8);
      state.room = room;
    }
    if (place !== this.place) this.stillFor = 0;
    this.senses = senses;
    this.place = place;
    this.left += minutes;
    for (; this.left >= TICK; this.left -= TICK) this.tick(TICK);
  }

  // Nobody watched. It ate, drank and slept as it liked.
  away(minutes: number, dark: number) {
    let asleep = 0;
    const senses = this.senses, favorite = this.favorite();
    for (let left = Math.min(minutes, LONGEST_AWAY); left > 0; left--) {
      const { needs } = this.state;
      asleep = needs.fatigue > (asleep ? 0.15 : 0.6 + this.random() * 0.3) ? 1 : 0;
      this.senses = { ...NOTHING, dark, asleep, warm: asleep * 0.5 };
      this.place = asleep ? favorite : '';
      this.tick(1);
      if (!asleep && needs.hunger > 0.5 + this.random() * 0.4) { this.relieve('hunger', 0.6); this.feel('ate'); }
      if (!asleep && needs.thirst > 0.5 + this.random() * 0.4) { this.relieve('thirst', 0.7); this.feel('drank'); }
      if (this.random() < needs.chill * 0.2) this.relieve('chill', 0.7); // it lay somewhere warm
      if (!asleep && this.random() < needs.itch * 0.2) this.relieve('itch', 0.7);
      if (!asleep && this.random() < needs.energy * 0.1) this.relieve('energy', 0.6);
    }
    this.senses = senses;
    this.place = '';
    this.stillFor = 0;
  }

  favorite = () => Object.entries(this.state.places).reduce((best, [name, { bond }]) => (bond > this.bondWith(best) ? name : best), '');

  // How much it wants each option right now.
  weigh(options: readonly Option[]): number[] {
    const { seed, places, habits } = this.state;
    const known: Partial<Record<Variable, number>> = {}, read = (v: Variable) => known[v] ??= this.read(v);
    return options.map(({ activity, place, wish, suits = 0, vital = false }) => {
      let score = suits + this.sum(wish, `to ${activity}`, vital ? 0 : 1.2, vital, read) + (vital ? 0 : 0.7 * (hash(seed, 'likes' + activity) - 0.5));
      const habit = habits[activity];
      if (habit) score += habit.liking * (0.2 + 0.5 * read('habitual')) - (vital ? 0 : habit.stale) * (0.9 + 0.8 * read('restless') - 0.5 * read('habitual'));
      if (place) {
        const { bond = 0, stale = 0 } = places[place] ?? {};
        // Loyal to one place or to none: bonds pull on some, and on others it is mostly having had enough of a place.
        score += 0.8 * (hash(seed, 'taste' + place) - 0.5) + this.sum([], `at ${place}`, 1, false, read) + this.sum([], `${activity} at ${place}`, 0.3, false, read)
          + bond * (0.2 + 1.6 * read('habitual') + 0.4 * read('anxiety')) - stale * (0.2 + 1.3 * read('restless') * (1 - read('habitual')) + 0.3 * read('boredom'));
      }
      return score;
    });
  }

  // Picks an option. The best one usually wins, but how usually depends on its state too.
  choose<O extends Option>(options: readonly O[]): O {
    const scores = this.weigh(options), { read } = this;
    const loose = 0.13 + 0.12 * read('whim') + 0.1 * read('restless') + 0.1 * read('daydream') - 0.08 * read('stubborn');
    const best = Math.max(...scores), chances = scores.map(score => Math.exp((score - best) / loose));
    let left = this.random() * chances.reduce((a, b) => a + b, 0);
    const chosen = options[chances.findIndex(chance => (left -= chance) < 0)] ?? options[scores.indexOf(best)];
    if (!chosen.vital && !chosen.idle) this.habit(chosen.activity).stale = clamp(this.habit(chosen.activity).stale + 0.4);
    return chosen;
  }

  // How it went: what feels good is done a little more often.
  finish(activity: string, worked: boolean) {
    const habit = this.habit(activity);
    habit.liking = Math.max(-1, Math.min(1, habit.liking * 0.98 + (worked ? this.pleasure() * 0.12 : -0.04)));
  }

  private habit = (activity: string) => (this.state.habits[activity] ??= { liking: 0, stale: 0 });

  // From -1 to 1.
  private pleasure() {
    const f = this.state.feelings;
    return Math.max(-1, Math.min(1, f.contentment + 0.5 * f.coziness + 0.4 * f.security + 0.3 * f.relief - f.anxiety - 0.6 * f.irritation - 0.4 * f.boredom - 0.15));
  }

  private tick(minutes: number) {
    const { state } = this;
    // All from the same moment, so that the order doesn't matter. Each variable is looked up only once.
    const known: Partial<Record<Variable, number>> = {}, read = (v: Variable) => known[v] ??= this.read(v);
    const needs = NEED_NAMES.map(name => this.sum(NEEDS[name].grows, name, 0, true, read) - this.sum(NEEDS[name].eases, name + ' eases', 0, true, read));
    const feelings = FEELING_NAMES.map(name => soften(this.sum(FEELINGS[name].terms, name, 0.6, false, read)));
    NEED_NAMES.forEach((name, i) => { state.needs[name] = clamp(state.needs[name] + needs[i] * minutes); });
    FEELING_NAMES.forEach((name, i) => {
      state.feelings[name] += (feelings[i] - state.feelings[name]) * (1 - Math.exp(-minutes / FEELINGS[name].minutes / SLOW));
    });
    state.whim = clamp(state.whim + (0.5 - state.whim) * minutes / 25 + (this.random() - 0.5) * Math.sqrt(minutes) * 0.27);
    state.pestered *= Math.exp(-minutes / 120);
    state.novelty *= Math.exp(-minutes / 400);
    state.aloneFor = this.senses.near > 0.8 ? 0 : state.aloneFor + minutes;
    state.age += minutes;
    // Trust comes from being near each other when all is well.
    state.trust = clamp(state.trust + 0.0012 * minutes * this.senses.near * (1 - state.trust) * Math.max(0, this.pleasure()) * (0.5 + state.traits.sociable));
    this.stillFor += minutes;
    for (const memory of Object.values(state.places)) {
      memory.bond *= Math.exp(-minutes / (60 * 24 * 6));
      memory.stale *= Math.exp(-minutes / 150);
    }
    for (const memory of Object.values(state.habits)) memory.stale *= Math.exp(-minutes / 100);
    if (this.place) {
      const memory = (state.places[this.place] ??= { bond: 0, stale: 0 });
      const learns = 0.001 + 0.006 * state.traits.habitual;
      const good = this.pleasure();
      memory.bond = clamp(memory.bond + learns * minutes * (good > 0 ? good * (1 - memory.bond) : good * memory.bond));
      // A pet of habits also lets go of the other places.
      for (const [name, other] of Object.entries(state.places)) if (name !== this.place) other.bond *= 1 - learns * minutes * 0.35 * state.traits.habitual;
      memory.stale += (1 - memory.stale) * (1 - Math.exp(-minutes / 70));
    }
  }
}
