import { CLASSIC } from './suites/classic';
import { FOREST } from './suites/forest';
import { MEDIEVAL } from './suites/medieval';
import { SPACE_AGE } from './suites/space';
import type { Suite } from './suites/suite';

// Furniture that matches. All suites have the same size and stand in the same place, because people, pets, books and
// shadows count on that: only what they look like differs. The boxes are in world.ts.
export type ThemeId = 'forest' | 'medieval' | 'space';
export type SuiteId = 'classic' | ThemeId;
export const SUITES: Record<SuiteId, Suite> = { classic: CLASSIC, forest: FOREST, medieval: MEDIEVAL, space: SPACE_AGE };
