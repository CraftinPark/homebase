import type { Feeling } from './feelings';
import type { Need } from './needs';
import type { Trait } from './traits';

// What a pet notices right now, each from 0 to 1.
export interface Senses {
  near: number; // how near the hero is
  heroMoves: number;
  dark: number;
  sunny: number;
  gloomy: number; // clouds or rain outside
  storm: number;
  music: number;
  warm: number; // where it is
  high: number;
  asleep: number;
  clock: number; // the time of day, from midnight to midnight
}

// What comes from the mind's own memory and rhythms.
export type Inner =
  | 'trust' // in the hero; it takes days to change
  | 'pestered' // how often the hero has made it move lately; it takes hours to forget
  | 'alone' // for how long the hero has been away
  | 'still' // for how long it has been at one place
  | 'homely' // how attached it is to this place
  | 'novelty' // how new the room looks
  | 'whim' // changes at random within minutes
  | 'tide' // slow waves that never repeat, with lengths of its own
  | 'moonphase' // a wave of about a day
  | 'lively' // in one of the spells in which it is up and about, a few times a day
  | 'myHour'; // around one time of day that means something to this pet only

export type Variable = Trait | Need | Feeling | Inner | keyof Senses;
