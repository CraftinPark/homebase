import type { Term } from './terms';
import type { Variable } from './variables';

// Feelings pull on each other all the time. Each one moves towards the sum of its terms, in about `minutes`.
// Most of them never cause anything by themselves: they color others, which may or may not tip what the pet does next.
export const FEELINGS = {
  contentment: { minutes: 12, terms: [[0.36], [-0.6, 'hunger', 'hunger'], [-0.5, 'thirst', 'thirst'], [-0.3, 'boredom'], [0.3, 'affection'], [0.3, 'warm', 'cozy'], [-0.3, 'irritation'], [0.2, 'security'], [-0.2, 'melancholy'], [-0.25, 'pestered']] },
  security: { minutes: 18, terms: [[0.25], [0.35, 'homely'], [0.3, 'bold'], [-0.7, 'anxiety'], [0.25, 'trust'], [0.2, 'high', 'climber'], [-0.3, 'storm', 'sensitive']] },
  anxiety: { minutes: 5, terms: [[-0.05], [0.7, 'storm', 'sensitive'], [0.3, 'sensitive', '!homely'], [0.3, 'suspicion'], [-0.3, 'bold'], [-0.25, 'near', 'trust'], [0.2, 'heroMoves', 'near', '!trust'], [0.12, 'tide']] },
  boredom: { minutes: 9, terms: [[0.35], [0.7, 'still', '!asleep', 'restless'], [0.4, 'still', 'curious'], [0.3, 'energy'], [-0.5, 'excitement'], [-0.3, 'patient'], [-0.2, 'daydream'], [0.15, 'whim']] },
  loneliness: { minutes: 20, terms: [[0.27], [0.9, 'alone', 'sociable'], [0.3, 'alone', 'affection'], [0.2, 'melancholy'], [-0.4, 'near'], [-0.3, 'independent'], [0.15, 'dark', 'sensitive']] },
  affection: { minutes: 15, terms: [[0.0], [0.3, 'sociable'], [0.4, 'near', 'trust'], [0.25, 'contentment'], [-0.4, 'irritation'], [0.2, 'nostalgia'], [-0.2, 'independent', '!loneliness'], [0.15, 'tide', 'trust'], [-0.3, 'pestered', '!patient']] },
  irritation: { minutes: 6, terms: [[0.02], [0.5, 'hunger', 'hunger', '!patient'], [0.35, 'heroMoves', 'near', 'independent'], [0.25, 'music', 'sensitive', 'fatigue'], [0.2, 'itch', 'tidy'], [0.2, 'impatience'], [-0.3, 'contentment'], [0.2, 'fatigue', '!asleep', 'stubborn'], [0.4, 'pestered']] },
  excitement: { minutes: 3, terms: [[0.5, 'energy', 'playful', '!fatigue'], [0.3, 'wonder'], [0.25, 'mischief'], [-0.4, 'asleep'], [0.2, 'dark', 'nocturnal'], [-0.2, 'melancholy'], [0.2, 'whim', 'energy']] },
  wonder: { minutes: 8, terms: [[0.27], [0.5, 'curious', 'novelty'], [0.25, 'curious', '!anxiety'], [0.25, 'boredom', 'curious'], [0.2, 'storm', 'bold'], [-0.3, 'fatigue'], [0.15, 'tide']] },
  suspicion: { minutes: 14, terms: [[0.12], [0.6, 'novelty', '!bold'], [0.3, '!trust', 'near'], [0.2, 'anxiety'], [-0.3, 'security'], [-0.1, 'curious'], [0.3, 'pestered']] },
  melancholy: { minutes: 45, terms: [[0.1], [0.4, 'loneliness'], [0.25, 'gloomy', 'sensitive'], [0.2, 'longing'], [0.2, 'moonphase', 'dreamy'], [-0.35, 'contentment'], [0.12, '!tide'], [-0.2, 'sunny']] },
  longing: { minutes: 30, terms: [[0.4, 'curious', 'boredom'], [0.3, 'nocturnal', 'dark'], [0.2, 'dreamy'], [-0.3, 'homely', 'habitual'], [0.2, 'nostalgia'], [-0.2, 'cozy']] },
  mischief: { minutes: 7, terms: [[0.5, 'playful', 'boredom'], [0.25, 'bold', 'energy'], [0.2, 'smugness'], [-0.4, 'anxiety'], [-0.3, 'fatigue'], [0.2, 'whim'], [0.15, 'loneliness', 'bold']] },
  smugness: { minutes: 10, terms: [[0.5, 'high', 'independent'], [0.3, 'pride'], [0.2, 'contentment', 'stubborn'], [-0.3, 'anxiety'], [-0.1, 'affection']] },
  pride: { minutes: 25, terms: [[-0.1], [0.3, 'tidy', '!itch'], [0.2, 'bold', '!itch'], [-0.3, 'melancholy'], [0.2, 'near', 'affection'], [0.1, 'smugness']] },
  nostalgia: { minutes: 40, terms: [[0.5, 'dreamy', 'homely'], [0.3, 'gloomy', 'dreamy'], [0.2, 'alone', 'trust'], [-0.3, 'excitement'], [0.15, 'moonphase']] },
  daydream: { minutes: 11, terms: [[0.6, 'dreamy', '!excitement'], [0.2, 'sunny'], [0.2, 'music'], [-0.4, 'hunger'], [0.2, 'longing'], [-0.2, 'anxiety']] },
  impatience: { minutes: 6, terms: [[0.5, 'hunger', '!patient'], [0.4, 'thirst', '!patient'], [0.3, 'restless', 'still'], [-0.3, 'fatigue'], [0.15, 'whim']] },
  coziness: { minutes: 7, terms: [[0.21], [0.6, 'warm', 'cozy'], [0.3, 'warm', 'homely'], [0.2, 'gloomy', 'homely'], [0.15, 'music', 'contentment'], [-0.3, 'energy'], [-0.3, 'irritation']] },
  relief: { minutes: 4, terms: [[0.2, 'contentment'], [-0.2, 'anxiety']] },
} as const satisfies Record<string, { minutes: number; terms: readonly Term<Variable>[] }>;

export type Feeling =
  | 'contentment' | 'security' | 'anxiety' | 'boredom' | 'loneliness' | 'affection' | 'irritation' | 'excitement' | 'wonder' | 'suspicion'
  | 'melancholy' | 'longing' | 'mischief' | 'smugness' | 'pride' | 'nostalgia' | 'daydream' | 'impatience' | 'coziness' | 'relief';
export const FEELING_NAMES = Object.keys(FEELINGS) as Feeling[];

// What happens to a pet, and what that does to its feelings at once.
export const EVENTS = {
  steppedOn: { anxiety: [[0.05], [0.2, 'sensitive'], [0.3, 'pestered']], irritation: [[0.03], [0.1, '!patient'], [0.4, 'pestered']], trust: [[-0.002, 'trust'], [-0.05, 'pestered', 'trust'], [-0.03, 'pestered', 'sensitive', 'trust']] },
  thunder: { anxiety: [[0.5, 'sensitive'], [0.2, '!bold']], wonder: [[0.3, 'bold', 'curious']] },
  newThings: { suspicion: [[0.4, '!bold']], wonder: [[0.5, 'curious']], boredom: [[-0.3]] },
  musicStarts: { wonder: [[0.2, 'curious']], anxiety: [[0.25, 'sensitive', '!homely']], daydream: [[0.2, 'dreamy']] },
  reunited: { excitement: [[0.4, 'sociable', 'loneliness'], [0.2, 'trust']], affection: [[0.3, 'trust']], loneliness: [[-0.3]], relief: [[0.4, 'loneliness']], irritation: [[0.15, 'stubborn', 'loneliness']] },
  ate: { contentment: [[0.2], [0.2, 'greedy']], relief: [[0.3]], irritation: [[-0.3]] },
  drank: { contentment: [[0.1]], relief: [[0.2]] },
  washed: { pride: [[0.2, 'tidy']], irritation: [[-0.15]], anxiety: [[-0.15]] },
  climbed: { pride: [[0.2, 'climber']], smugness: [[0.2, 'independent']], boredom: [[-0.2]] },
  ran: { excitement: [[-0.2]], mischief: [[-0.3]], boredom: [[-0.4]], contentment: [[0.15, 'playful']] },
  looked: { boredom: [[-0.2]], longing: [[0.15, 'dreamy'], [-0.15, 'patient']], wonder: [[-0.1]] },
  kept: { affection: [[0.2, 'sociable']], loneliness: [[-0.4]], trust: [[0.004, '!trust'], [0.008, 'sociable', '!trust']] },
  ignored: { loneliness: [[0.1]], irritation: [[0.15, '!patient']], pride: [[-0.15]], trust: [[-0.002, 'trust']] },
  hid: { anxiety: [[-0.2]], relief: [[0.3]] },
  explored: { boredom: [[-0.3]], wonder: [[-0.15]] },
} as const satisfies Record<string, Partial<Record<Feeling | 'trust', readonly Term<Variable>[]>>>;
export type Event = keyof typeof EVENTS;
