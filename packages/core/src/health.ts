import { newId, type Data, type Goal, type Weight, type WeightUnit } from './data';

const LB = 2.2046226218;
export const fromKg = (kg: number, unit: WeightUnit) => (unit === 'lb' ? kg * LB : kg);
export const toKg = (value: number, unit: WeightUnit) => (unit === 'lb' ? value / LB : value);
export const formatWeight = (kg: number, unit: WeightUnit) => `${fromKg(kg, unit).toFixed(1)} ${unit}`;

// One entry per day: logging again on the same day replaces it.
export function logWeight(data: Data, date: string, value: number): Data {
  const entry: Weight = { date, kg: toKg(value, data.unit) };
  const weights = [...data.weights.filter(w => w.date !== date), entry].sort((a, b) => a.date.localeCompare(b.date));
  return { ...data, weights };
}

export const deleteWeight = (data: Data, date: string): Data =>
  ({ ...data, weights: data.weights.filter(w => w.date !== date) });

export const setWeightGoal = (data: Data, value: number | null): Data =>
  ({ ...data, weightGoal: value ? toKg(value, data.unit) : null });

export function weightSummary({ weights, weightGoal, unit }: Data): { latest: string; toGoal: string | null } | null {
  const last = weights[weights.length - 1];
  if (!last) return null;
  let toGoal = null;
  if (weightGoal) {
    const diff = Math.abs(fromKg(last.kg, unit) - fromKg(weightGoal, unit)).toFixed(1);
    toGoal = Number(diff) === 0 ? 'At your goal' : `${diff} ${unit} from your goal of ${formatWeight(weightGoal, unit)}`;
  }
  return { latest: formatWeight(last.kg, unit), toGoal };
}

// The value range and grid lines for a chart of these weights, in the chosen unit.
export function weightScale(weights: Weight[], goal: number | null, unit: WeightUnit) {
  const values = [...weights.map(w => w.kg), ...(goal ? [goal] : [])].map(kg => fromKg(kg, unit));
  const min = Math.min(...values), max = Math.max(...values);
  const pad = Math.max(1, (max - min) * 0.1);
  const lo = min - pad, hi = max + pad;
  return { lo, hi, ticks: [0, 1, 2, 3].map(i => lo + pad / 2 + (hi - lo - pad) * i / 3) };
}

const round = (n: number) => Math.round(n * 100) / 100;

export function addGoal(data: Data, input: { name: string; target: number; unit: string }): Data {
  const name = input.name.trim();
  if (!name || !(input.target > 0)) return data;
  return { ...data, goals: [...data.goals, { id: newId(), name, target: input.target, unit: input.unit.trim(), current: 0 }] };
}

export const changeGoal = (data: Data, id: string, by: number): Data =>
  ({ ...data, goals: data.goals.map(g => (g.id === id ? { ...g, current: Math.max(0, round(g.current + by)) } : g)) });

export const deleteGoal = (data: Data, id: string): Data => ({ ...data, goals: data.goals.filter(g => g.id !== id) });

export function goalProgress(goal: Goal) {
  const done = goal.current >= goal.target;
  return {
    done,
    percent: Math.min(100, goal.current / goal.target * 100),
    text: `${round(goal.current)} of ${round(goal.target)} ${goal.unit}`.trim() + (done ? ' · ✓ Done' : ''),
  };
}
