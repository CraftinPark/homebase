export type BookStatus = 'reading' | 'want' | 'read';
export type WeightUnit = 'kg' | 'lb';

export interface Book {
  id: string;
  title: string;
  author: string;
  status: BookStatus;
  finished: string; // YYYY-MM-DD, or empty
  rating: number; // 1 to 5, or 0 for none
}
export interface Weight { date: string; kg: number }
export interface Goal { id: string; name: string; target: number; unit: string; current: number }

export interface Data {
  books: Book[];
  weights: Weight[]; // by date, oldest first
  weightGoal: number | null; // in kg
  unit: WeightUnit;
  goals: Goal[];
}

export const emptyData = (): Data => ({ books: [], weights: [], weightGoal: null, unit: 'kg', goals: [] });

export function parseBackup(text: string): Data {
  const d = JSON.parse(text);
  if (!['books', 'weights', 'goals'].every(k => Array.isArray(d?.[k]))) throw new Error('Not a Homebase backup');
  return { ...emptyData(), ...d };
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

// The local date as YYYY-MM-DD.
export function today(date = new Date()): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}
