export type Page = 'home' | 'books' | 'health' | 'data';

// The lights that can be turned on and off.
export type LightName = 'ceiling' | 'string' | 'lamp' | 'desklamp';
export const LIGHTS: Record<LightName, string> = {
  ceiling: 'room light', string: 'string lights', lamp: 'floor lamp', desklamp: 'desk lamp',
};

// What using an object in the room does: open a page, or turn the music or a light on or off.
export type Use = Page | 'music' | LightName;
export const isLight = (use: Use): use is LightName => use in LIGHTS;

export const PAGES: { id: Page; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'books', label: 'Books' },
  { id: 'health', label: 'Health' },
  { id: 'data', label: 'Data' },
];
