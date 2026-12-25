import { newId, type Data, type Food, type Meal, type Nutrition } from './data';
import { addDays, weekStart } from './health';

export const MACROS = [
  { id: 'protein', label: 'Protein', kcal: 4 },
  { id: 'carbs', label: 'Carbs', kcal: 4 },
  { id: 'fat', label: 'Fat', kcal: 9 },
] as const;

export const MEALS: { id: Meal; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' }, { id: 'lunch', label: 'Lunch' }, { id: 'dinner', label: 'Dinner' }, { id: 'snack', label: 'Snack' },
];

// The meal people usually have at this hour.
export function mealAt(hour: number): Meal {
  if (hour >= 5 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 15) return 'lunch';
  return hour >= 17 && hour < 22 ? 'dinner' : 'snack';
}

const round = (n: number) => Math.round(n * 10) / 10;
const amount = (n: number) => (n > 0 && Number.isFinite(n) ? round(n) : 0);

// Without calories, they are worked out from the macros.
function clean(n: Nutrition): Nutrition {
  const macros = { protein: amount(n.protein), carbs: amount(n.carbs), fat: amount(n.fat) };
  return { ...macros, kcal: Math.round(amount(n.kcal) || MACROS.reduce((sum, m) => sum + macros[m.id] * m.kcal, 0)) };
}

export type FoodInput = Omit<Food, 'id'>; // with the numbers for one serving

const times = (n: Nutrition, by: number): Nutrition => ({
  kcal: Math.round(n.kcal * by), protein: round(n.protein * by), carbs: round(n.carbs * by), fat: round(n.fat * by),
});
export const perServing = (food: Food): Nutrition => times(food, 1 / (food.servings ?? 1));

// Adds a food to a day, or replaces the one with this id.
export function saveFood(data: Data, input: FoodInput, id?: string): Data {
  const name = input.name.trim();
  if (!name) return data;
  const servings = Math.round((input.servings ?? 1) * 100) / 100 || 1;
  const food: Food = { id: id ?? newId(), date: input.date, name, servings, ...times(clean(input), servings) };
  if (input.meal) food.meal = input.meal;
  return { ...data, foods: id ? data.foods.map(f => (f.id === id ? food : f)) : [...data.foods, food] };
}

export const deleteFood = (data: Data, id: string): Data => ({ ...data, foods: data.foods.filter(f => f.id !== id) });

// A target of 0 means none.
export const setDietTarget = (data: Data, target: Nutrition): Data => ({ ...data, dietTarget: clean(target) });

export const foodsOn = (foods: Food[], date: string) => foods.filter(f => f.date === date);

export const totalOf = (foods: Nutrition[]): Nutrition => foods.reduce<Nutrition>((sum, f) => ({
  kcal: sum.kcal + f.kcal,
  protein: round(sum.protein + f.protein),
  carbs: round(sum.carbs + f.carbs),
  fat: round(sum.fat + f.fat),
}), { kcal: 0, protein: 0, carbs: 0, fat: 0 });

export interface KnownFood extends Nutrition { name: string; servings: number; count: number; meal?: Meal }

// The foods eaten before, latest first and each name once, with the latest numbers for one serving.
export function knownFoods(foods: Food[]): KnownFood[] {
  const known = new Map<string, KnownFood>();
  for (const f of [...foods].reverse()) {
    const key = f.name.toLowerCase(), old = known.get(key);
    if (old) old.count++;
    else known.set(key, { name: f.name, servings: f.servings ?? 1, count: 1, meal: f.meal, ...perServing(f) });
  }
  return [...known.values()];
}

// The foods eaten most often.
export const usualFoods = (foods: Food[], limit = 8) =>
  knownFoods(foods).sort((a, b) => b.count - a.count).slice(0, limit);

// The week of a date, from Monday. The average is of the days with food, so that days not tracked don't lower it.
export function dietWeek(foods: Food[], date: string) {
  const start = weekStart(date);
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(start, i), eaten = foodsOn(foods, day);
    return { date: day, tracked: eaten.length > 0, ...totalOf(eaten) };
  });
  const tracked = days.filter(d => d.tracked);
  const sum = totalOf(tracked), n = Math.max(1, tracked.length);
  const average: Nutrition = {
    kcal: Math.round(sum.kcal / n), protein: Math.round(sum.protein / n), carbs: Math.round(sum.carbs / n), fat: Math.round(sum.fat / n),
  };
  return { days, tracked: tracked.length, average };
}
