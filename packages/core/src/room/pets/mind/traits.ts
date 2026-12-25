import { clamp } from './terms';

// What a pet is born with, each from 0 to 1. They never change. Hidden tendencies lie under them, so that some often go
// together, but no trait follows from another.
const TENDENCIES = 4; // nerve, warmth towards others, drive, order
const LEANS = {
  bold: [1, 0.2, 0.3, 0], sociable: [0.3, 1, 0.1, 0], curious: [0.6, 0, 0.7, -0.3], playful: [0.2, 0.3, 0.9, -0.2],
  lazy: [0, 0.1, -1, 0.1], independent: [0.4, -0.8, 0, 0.2], patient: [0.2, 0.2, -0.4, 0.6], greedy: [0, 0, -0.3, -0.5],
  thirsty: [0, 0, 0.2, 0], cozy: [-0.3, 0.4, -0.5, 0.2], climber: [0.7, -0.2, 0.5, 0], habitual: [-0.3, 0, -0.2, 1],
  restless: [0, -0.1, 0.8, -0.7], sensitive: [-0.9, 0.3, 0.1, 0.2], nocturnal: [0.1, -0.2, 0.2, -0.3],
  tidy: [0, 0, 0, 0.9], stubborn: [0.4, -0.3, 0, 0.3], dreamy: [-0.2, 0.1, -0.3, -0.4],
} as const satisfies Record<string, readonly number[]>;

export type Trait = keyof typeof LEANS;
export const TRAITS = Object.keys(LEANS) as Trait[];

export function bornWith(random: () => number): Record<Trait, number> {
  const bell = () => (random() + random() + random() + random() - 2) * 1.7;
  const tendencies = Array.from({ length: TENDENCIES }, bell);
  return Object.fromEntries(TRAITS.map(trait => {
    const lean = (LEANS[trait] as readonly number[]).reduce((sum, weight, i) => sum + weight * tendencies[i], 0);
    return [trait, clamp(0.5 + 0.24 * lean + 0.24 * bell())];
  })) as Record<Trait, number>;
}
