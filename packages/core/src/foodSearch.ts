import type { Food, Nutrition } from './data';
import { knownFoods } from './diet';
import { FOOD_DATABASE } from './foodDatabase';

export interface FoodMatch extends Nutrition { name: string; serving: string; yours: boolean; product?: boolean }

const words = (text: string) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f']/g, '').normalize('NFC')
  .split(/[^\p{L}\p{N}]+/u).filter(Boolean);

function editDistance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

// How well a name fits what was typed, from 0 to 1. Spaces, accents and small typos don't matter.
function fit(typed: string[], name: string): number {
  const nameWords = words(name);
  const a = typed.join(''), b = nameWords.join('');
  if (a === b) return 1;
  if (b.startsWith(a)) return 0.9;
  if (typed.every(t => nameWords.some(w => w.startsWith(t)))) return 0.8;
  if (a.length > 1 && b.includes(a)) return 0.7;
  if (a.length < 4) return 0;
  const similar = 1 - editDistance(a, b) / Math.max(a.length, b.length);
  return similar >= 0.65 ? similar * 0.7 : 0;
}

// Foods for what was typed, best first. Your own come before those of the database, with your numbers.
export function searchFoods(query: string, foods: Food[], limit = 7): FoodMatch[] {
  const typed = words(query);
  if (typed.length === 0) return [];
  const yours = knownFoods(foods).map(f => ({ ...f, serving: 'your entry', yours: true, score: fit(typed, f.name) + 0.15 }))
    .filter(f => f.score > 0.15);
  const names = new Set(yours.map(f => f.name.toLowerCase()));
  const others = FOOD_DATABASE.filter(f => !names.has(f.name.toLowerCase())).map(f => ({
    ...f, yours: false, score: Math.max(fit(typed, f.name), ...f.aliases.map(alias => fit(typed, alias) * 0.98)),
  })).filter(f => f.score > 0);
  return [...yours, ...others].sort((a, b) => b.score - a.score).slice(0, limit)
    .map(({ name, serving, yours, kcal, protein, carbs, fat }) => ({ name, serving, yours, kcal, protein, carbs, fat }));
}
