import type { Term } from './terms';
import type { Variable } from './variables';

// What the body asks for, from 0 to 1. `grows` is how much each minute adds; what lowers a need is in `eases`, and in
// what the pet does (`relieve` in its activities).
export const NEEDS = {
  hunger: { grows: [[0.008], [0.007, 'greedy'], [-0.005, 'asleep']], eases: [] },
  thirst: { grows: [[0.011], [0.008, 'thirsty'], [0.006, 'warm'], [-0.006, 'asleep']], eases: [] },
  fatigue: { grows: [[0.018, '!asleep'], [0.018, 'lazy', '!asleep'], [0.01, 'excitement', '!asleep']], eases: [[0.14, 'asleep'], [0.05, 'asleep', 'homely']] },
  // How much it wants to be clean, warm, and to run.
  itch: { grows: [[0.02], [0.04, 'tidy'], [0.02, 'anxiety']], eases: [] },
  chill: { grows: [[0.02, '!warm'], [0.03, 'dark', '!warm'], [0.02, 'cozy', '!warm']], eases: [[0.25, 'warm'], [0.03, 'asleep']] },
  energy: { grows: [[0.008], [0.03, 'playful'], [0.03, 'asleep']], eases: [[0.01, 'lazy']] },
} as const satisfies Record<string, { grows: readonly Term<Variable>[]; eases: readonly Term<Variable>[] }>;

export type Need = 'hunger' | 'thirst' | 'fatigue' | 'itch' | 'chill' | 'energy';
export const NEED_NAMES = Object.keys(NEEDS) as Need[];
