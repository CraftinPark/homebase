import type { Term } from './terms';
import type { Variable } from './variables';

// What the body asks for, from 0 to 1. `grows` is how much each minute adds; what lowers a need is in `eases`, and in
// what the pet does (`relieve` in its activities).
export const NEEDS = {
  hunger: { grows: [[0.0035], [0.002, 'greedy'], [-0.002, 'asleep']], eases: [] },
  thirst: { grows: [[0.004], [0.002, 'thirsty'], [0.001, 'warm'], [-0.002, 'asleep']], eases: [] },
  fatigue: { grows: [[0.005, '!asleep'], [0.004, 'lazy', '!asleep'], [0.003, 'excitement', '!asleep']], eases: [[0.01, 'asleep'], [0.004, 'asleep', 'homely']] },
  // How much it wants to be clean, warm, and to run.
  itch: { grows: [[0.003], [0.007, 'tidy'], [0.004, 'anxiety']], eases: [[0.006, 'itch']] },
  chill: { grows: [[0.003, '!warm'], [0.005, 'dark', '!warm'], [0.004, 'cozy', '!warm']], eases: [[0.05, 'warm'], [0.01, 'asleep']] },
  energy: { grows: [[0.001], [0.005, 'playful'], [0.003, 'asleep']], eases: [[0.002, 'lazy'], [0.006, 'energy', 'energy']] },
} as const satisfies Record<string, { grows: readonly Term<Variable>[]; eases: readonly Term<Variable>[] }>;

export type Need = 'hunger' | 'thirst' | 'fatigue' | 'itch' | 'chill' | 'energy';
export const NEED_NAMES = Object.keys(NEEDS) as Need[];
