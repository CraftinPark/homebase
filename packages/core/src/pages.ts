export type Page = 'home' | 'books' | 'health';

export const PAGES: { id: Page; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'books', label: 'Books' },
  { id: 'health', label: 'Health' },
];
