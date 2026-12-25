import { hash, type Term } from './terms';
import type { Variable } from './variables';

// Quirks are links in the mind of one pet that nobody wrote: something that it feels, wants or likes more or less when
// a few unrelated things come together, such as the bookcase when there is music and it is a little hungry. They come from
// the seed, so a pet keeps them for life, and nothing in the app says what they are.
const CAN_MATTER: Variable[] = [
  'near', 'heroMoves', 'dark', 'sunny', 'gloomy', 'storm', 'music', 'warm', 'high',
  'trust', 'alone', 'still', 'homely', 'novelty', 'whim', 'tide', 'moonphase', 'myHour',
  'hunger', 'thirst', 'fatigue', 'itch', 'chill', 'energy',
  'contentment', 'security', 'anxiety', 'boredom', 'loneliness', 'affection', 'irritation', 'excitement', 'wonder', 'suspicion',
  'melancholy', 'longing', 'mischief', 'smugness', 'pride', 'nostalgia', 'daydream', 'impatience', 'coziness', 'relief',
];

// The quirks about one thing, such as a feeling. `often` is how many there are on average.
export function quirksOf(seed: number, about: string, often: number): Term<Variable>[] {
  return Array.from({ length: 3 }, (_, i) => `${about} quirk ${i}`).filter(name => hash(seed, name) < often / 3).map(name => {
    // The variables that draw the highest numbers. A variable added later changes few quirks of the pets that exist.
    const drawn = CAN_MATTER.map(v => ({ v, luck: hash(seed, name + v) })).sort((a, b) => b.luck - a.luck);
    const variables = drawn.slice(0, hash(seed, name + 'many') < 0.6 ? 2 : 3).map(({ v }) => (hash(seed, name + v + '!') < 0.35 ? `!${v}` as const : v));
    const weight = (0.5 + 1.3 * hash(seed, name + 'weight') ** 2) * (hash(seed, name + 'sign') < 0.6 ? 1 : -1);
    return [weight, ...variables];
  });
}
