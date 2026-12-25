import { newId, today, type Data, type Goal, type Weight, type WeightUnit } from './data';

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

const DAY_MS = 86_400_000;
export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

// The Monday of a date's week.
export const weekStart = (date: string) => addDays(date, -((new Date(Date.parse(date)).getUTCDay() + 6) % 7));

export interface Week { start: string; kg: number; days: number } // average weight, and how many days it is from

// Single days swing with food and water, so weeks are what counts.
export function weeklyAverages(weights: Weight[]): Week[] {
  const weeks = new Map<string, number[]>();
  for (const { date, kg } of weights) {
    const start = weekStart(date);
    weeks.set(start, [...(weeks.get(start) ?? []), kg]);
  }
  return [...weeks].sort(([a], [b]) => a.localeCompare(b))
    .map(([start, kgs]) => ({ start, kg: kgs.reduce((a, b) => a + b) / kgs.length, days: kgs.length }));
}

// The difference as shown, from the rounded numbers next to it.
export function formatChange(from: number, to: number, unit: WeightUnit): string {
  const diff = Number(fromKg(to, unit).toFixed(1)) - Number(fromKg(from, unit).toFixed(1));
  const text = Math.abs(diff).toFixed(1);
  return text === '0.0' ? `±0.0 ${unit}` : `${diff > 0 ? '+' : '−'}${text} ${unit}`;
}

export interface WeightSummary {
  title: string;
  average: string;
  days: number;
  change: string | null; // since the week with entries before it
  toGoal: string | null;
}

export function weightSummary({ weights, weightGoal, unit }: Data, date = today()): WeightSummary | null {
  const weeks = weeklyAverages(weights);
  const week = weeks[weeks.length - 1], before = weeks[weeks.length - 2];
  if (!week) return null;
  let toGoal = null;
  if (weightGoal) {
    const left = formatChange(week.kg, weightGoal, unit);
    toGoal = left.startsWith('±') ? 'At your goal' : `${left} to your goal of ${formatWeight(weightGoal, unit)}`;
  }
  return {
    title: week.start === weekStart(date) ? 'This week' : `Week of ${week.start}`,
    average: formatWeight(week.kg, unit),
    days: week.days,
    change: before ? `${formatChange(before.kg, week.kg, unit)} from ${before.start === addDays(week.start, -7) ? 'the week before' : `the week of ${before.start}`}` : null,
    toGoal,
  };
}

// The value range and round grid lines for a chart of these weights, in the chosen unit.
export function weightScale(kgs: number[], unit: WeightUnit) {
  const values = kgs.map(kg => fromKg(kg, unit));
  const min = Math.min(...values), max = Math.max(...values);
  const step = [0.5, 1, 2, 5, 10, 20, 50, 100].find(s => (max - min) / s <= 5) ?? 200;
  const lo = Math.floor(min / step) * step;
  let hi = Math.ceil(max / step) * step;
  if (hi === lo) hi += step;
  return { lo, hi, ticks: Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step) };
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
