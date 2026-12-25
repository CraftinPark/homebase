import type { Around, Perch, Tile } from './pet';

// The places in the room that a pet can get attached to. All other tiles are just floor.
export interface Place {
  perch?: Perch; // above the floor
  tiles: readonly Tile[]; // or on it
  high?: boolean; hidden?: boolean; soft?: boolean; view?: boolean;
  warm?: (around: Around) => number;
}

export const PLACES = {
  bed: { perch: { x: 33, y: 108, base: 128.5, from: [[3, 6], [3, 7]] }, tiles: [], soft: true, warm: () => 0.6 },
  sill: { perch: { x: 120, y: 38, base: 1, from: [[7, 3]] }, tiles: [], high: true, view: true, warm: ({ sunny }) => (sunny ? 0.6 : 0) },
  shelf: { perch: { x: 26, y: 20, base: 64.5, from: [[1, 4], [2, 4]] }, tiles: [], high: true, hidden: true, warm: () => 0.2 },
  sun: { tiles: [[6, 5], [5, 6], [6, 6]], warm: ({ sunny }) => (sunny ? 1 : 0) },
  lamp: { tiles: [[13, 7], [13, 8], [14, 8]], warm: ({ lamp }) => (lamp ? 0.8 : 0) },
  music: { tiles: [[12, 9], [12, 10], [11, 9]], warm: ({ music }) => (music ? 0.4 : 0.1) },
  mat: { tiles: [[8, 7], [9, 6], [9, 7], [7, 8]], soft: true, warm: () => 0.3 },
  corner: { tiles: [[14, 3], [14, 4]], hidden: true },
  bedside: { tiles: [[1, 5], [2, 5]], hidden: true, warm: () => 0.2 },
  bedEnd: { tiles: [[1, 8], [2, 8]], hidden: true },
  desk: { tiles: [[8, 3], [9, 4], [10, 4]], warm: () => 0.1 },
  front: { tiles: [[5, 10], [6, 10], [7, 10], [8, 10]] },
} satisfies Record<string, Place>;
export type PlaceName = keyof typeof PLACES;
export const PLACE_NAMES = Object.keys(PLACES) as PlaceName[];
export const isPlace = (name: string): name is PlaceName => name in PLACES;
export const placeOf = (name: PlaceName): Place => PLACES[name];

// The place at a tile or perch, if any.
export const placeAt = (tile: Tile, perch: Perch | null): PlaceName | undefined => PLACE_NAMES.find(name => {
  const place = placeOf(name);
  return perch ? place.perch === perch : place.tiles.some(([c, r]) => c === tile[0] && r === tile[1]);
});

// Where a pet stands to eat and to drink. The bowls are to the left.
export const BOWLS: { food: Tile; water: Tile } = { food: [1, 9], water: [1, 10] };
