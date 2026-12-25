// What opens when you use an object in the room.
export type View = 'shelf' | 'chart' | 'scale' | 'goals' | 'computer';

// `label` says what using the object does, and `link` is its name in menus.
export const VIEWS: Record<View, { label: string; link: string }> = {
  shelf: { label: 'Browse your books', link: 'Books' },
  chart: { label: 'Weight graph', link: 'Weight' },
  scale: { label: 'Weigh in', link: 'Weigh in' },
  goals: { label: 'Fitness goals', link: 'Goals' },
  computer: { label: 'Your data', link: 'Data' },
};
export const VIEW_NAMES = Object.keys(VIEWS) as View[];
