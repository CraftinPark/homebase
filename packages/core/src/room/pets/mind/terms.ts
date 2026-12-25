// The small language in which the mind is written. A term is a weight times some variables, each from 0 to 1, and
// `!name` is how much something is missing: [0.7, 'alone', 'sociable', '!independent'] is strong only for a sociable
// pet that is alone and not independent. Naming a variable twice makes it matter only when it is high.
export type Term<V extends string> = readonly [weight: number, ...variables: (V | `!${V}`)[]];

export const clamp = (value: number) => Math.min(1, Math.max(0, value));

// A number from 0 to 1 that is always the same for the same pet and text.
export function hash(seed: number, text: string): number {
  let h = seed ^ 0x9e3779b9;
  for (const letter of text) h = Math.imul(h ^ letter.charCodeAt(0), 0x5bd1e995) ^ (h >>> 13);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32;
}

// Terms, ready to be added up quickly. Every pet weighs each term differently: some hardly matter to it, some matter
// twice as much, and a few work the other way around. What the body needs is `steady`: about the same for all.
export type Sum<V extends string> = { weight: number; variables: { name: V; missing: boolean }[] }[];
export const prepare = <V extends string>(terms: readonly Term<V>[], seed: number, about: string, steady = false): Sum<V> =>
  terms.map(([weight, ...variables]) => ({
    weight: weight * (steady || !variables.length ? 0.8 + 0.4 * hash(seed, about + variables.join()) : ownWeight(seed, about + variables.join())),
    variables: variables.map(v => (v[0] === '!' ? { name: v.slice(1) as V, missing: true } : { name: v as V, missing: false })),
  }));

function ownWeight(seed: number, term: string) {
  const size = 2.3 * hash(seed, term) ** 1.3;
  return hash(seed, term + 'turned') < 0.06 ? -size : size;
}

export function add<V extends string>(sum: Sum<V>, read: (variable: V) => number): number {
  let total = 0;
  for (const { weight, variables } of sum) {
    let part = weight;
    for (const { name, missing } of variables) part *= missing ? 1 - read(name) : read(name);
    total += part;
  }
  return total;
}

// From any sum to between 0 and 1: 0.35 is in the middle, and the ends are never quite reached.
export const soften = (sum: number) => 1 / (1 + Math.exp(-5.5 * (sum - 0.35)));
