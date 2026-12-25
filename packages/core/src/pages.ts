export type Page = 'home' | 'books' | 'health' | 'data';

// What using an object in the room does: open a page, or turn the music on or off.
export type Use = Page | 'music';

export const PAGES: { id: Page; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'books', label: 'Books' },
  { id: 'health', label: 'Health' },
  { id: 'data', label: 'Data' },
];
