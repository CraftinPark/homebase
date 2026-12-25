export type Page = 'home' | 'books' | 'health';

export const PAGES: { id: Page; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'books', label: 'Books' },
  { id: 'health', label: 'Health' },
];

// What opens when you use an object in a room.
export type View = 'computer' | 'shelf' | 'scale' | 'chart' | 'goals';

export const VIEWS: Record<View, { page: Page; label: string }> = {
  computer: { page: 'home', label: 'Your data' },
  shelf: { page: 'books', label: 'Browse your books' },
  scale: { page: 'health', label: 'Weigh in' },
  chart: { page: 'health', label: 'Weight graph' },
  goals: { page: 'health', label: 'Fitness goals' },
};
