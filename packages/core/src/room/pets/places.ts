import { isIn, type Box, type Point } from '../space';
import { thingNamed } from '../world';
import type { Around, Perch } from './pet';

// The places in the room that a pet can get attached to. The rest is just floor.
export interface Place {
  perch?: Perch; // above the floor
  area?: Box; // or anywhere in here on it
  high?: boolean; hidden?: boolean; soft?: boolean; view?: boolean;
  warm?: (around: Around) => number;
}

const over = (name: 'bed' | 'shelf' | 'bible') => thingNamed(name).front + 0.5;

export const PLACES = {
  bed: { perch: { x: 33, y: 108, base: over('bed'), from: [{ x: 55, y: 108 }, { x: 55, y: 119 }] }, soft: true, warm: () => 0.6 },
  sill: { perch: { x: 120, y: 38, base: over('bible'), from: [{ x: 120, y: 69 }, { x: 108, y: 70 }] }, high: true, view: true, warm: ({ sunny }) => (sunny ? 0.6 : 0) },
  shelf: { perch: { x: 26, y: 20, base: over('shelf'), from: [{ x: 26, y: 69 }, { x: 38, y: 70 }] }, high: true, hidden: true, warm: () => 0.2 },
  sun: { area: { x: 80, y: 78, w: 34, h: 40 }, warm: ({ sunny }) => (sunny ? 1 : 0) },
  lamp: { area: { x: 200, y: 108, w: 40, h: 38 }, warm: ({ lamp }) => (lamp ? 0.8 : 0) },
  music: { area: { x: 178, y: 148, w: 34, h: 28 }, warm: ({ music }) => (music ? 0.4 : 0.1) },
  mat: { area: { x: 116, y: 98, w: 50, h: 44 }, soft: true, warm: () => 0.3 },
  corner: { area: { x: 222, y: 48, w: 18, h: 34 }, hidden: true },
  bedside: { area: { x: 18, y: 72, w: 30, h: 23 }, hidden: true, warm: () => 0.2 },
  bedEnd: { area: { x: 4, y: 127, w: 44, h: 18 }, hidden: true },
  desk: { area: { x: 126, y: 58, w: 62, h: 22 }, warm: () => 0.1 },
  front: { area: { x: 78, y: 160, w: 70, h: 16 } },
} satisfies Record<string, Place>;
export type PlaceName = keyof typeof PLACES;
export const PLACE_NAMES = Object.keys(PLACES) as PlaceName[];
export const isPlace = (name: string): name is PlaceName => name in PLACES;
export const placeOf = (name: PlaceName): Place => PLACES[name];

// The place at a point or perch, if any.
export const placeAt = (at: Point, perch: Perch | null): PlaceName | undefined => PLACE_NAMES.find(name => {
  const place = placeOf(name);
  return perch ? place.perch === perch : place.area && isIn(at, place.area);
});
export const middleOf = ({ perch, area }: Place): Point => perch?.from[0] ?? { x: area!.x + area!.w / 2, y: area!.y + area!.h / 2 };

// Where a pet stands to eat and to drink. The bowls are to the left.
export const BOWLS: { food: Point; water: Point } = { food: { x: 24, y: 157 }, water: { x: 24, y: 173 } };
