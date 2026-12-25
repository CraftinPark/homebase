import { clamp } from './terms';

// What a pet is born with, each from 0 to 1. They never change. No trait says anything about another one, and about one
// in ten is extreme. There are no types of characters: what a pet is like comes from all of them, and from its quirks.
export type Trait =
  | 'bold' | 'sociable' | 'curious' | 'playful' | 'lazy' | 'independent' | 'patient' | 'greedy' | 'thirsty' | 'cozy' | 'climber'
  | 'habitual' | 'restless' | 'sensitive' | 'nocturnal' | 'tidy' | 'stubborn' | 'dreamy';
export const TRAITS: Trait[] = [
  'bold', 'sociable', 'curious', 'playful', 'lazy', 'independent', 'patient', 'greedy', 'thirsty', 'cozy', 'climber',
  'habitual', 'restless', 'sensitive', 'nocturnal', 'tidy', 'stubborn', 'dreamy',
];

export function bornWith(random: () => number): Record<Trait, number> {
  const bell = () => (random() + random() + random() + random() - 2) * 1.7;
  return Object.fromEntries(TRAITS.map(trait => [trait, clamp(0.5 + 0.3 * bell())])) as Record<Trait, number>;
}
