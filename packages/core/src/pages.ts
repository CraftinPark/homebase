export type Page = 'home' | 'books' | 'faith' | 'health' | 'routines' | 'todos' | 'data';

// The lights that can be turned on and off.
export type LightName = 'ceiling' | 'lamp' | 'desklamp' | 'bedlamp';
export const LIGHTS: Record<LightName, string> = {
  ceiling: 'room light', lamp: 'floor lamp', desklamp: 'desk lamp', bedlamp: 'bedside lamp',
};

// What using an object in the room does: open a page, go to sleep, or turn the music or a light on or off.
export type Use = Page | 'music' | 'sleep' | LightName;
export const isLight = (use: Use): use is LightName => use in LIGHTS;

export const PAGES: { id: Page; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'books', label: 'Books' },
  { id: 'faith', label: 'Faith' },
  { id: 'health', label: 'Health' },
  { id: 'routines', label: 'Routines' },
  { id: 'todos', label: 'To-do' },
  { id: 'data', label: 'Data' },
];
