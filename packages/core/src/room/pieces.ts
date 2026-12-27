import { roomBible } from '../faith';
import { roomBooks } from '../library';
import { roomTodos } from './board';
import { FLOOR_PAINT, WALL_PAINT, type RoomStyle } from './decoration';
import { playerAt } from './player';
import { furniture, type Rect } from './sprites';
import type { ThingName } from './world';

// Pictures of furniture on its own, for Customize: how large, how much of it is wall, and where each thing goes.
export type FurnitureKind = 'bed' | 'books' | 'board' | 'desk' | 'fridge' | 'music';
export const PIECES: Record<FurnitureKind, { w: number; h: number; wall: number; things: [ThingName, number, number][] }> = {
  bed: { w: 80, h: 60, wall: 14, things: [['bedlamp', 8, 6], ['bed', 8, 22], ['lamp', 61, 38]] },
  books: { w: 88, h: 66, wall: 42, things: [['shelf', 4, 42], ['booktable', 52, 42]] },
  board: { w: 48, h: 36, wall: 36, things: [['board', 7, 6]] },
  desk: { w: 64, h: 48, wall: 27, things: [['desk', 8, 27], ['desklamp', 40, 27]] },
  fridge: { w: 72, h: 54, wall: 35, things: [['fridge', 20, 35]] },
  music: { w: 56, h: 42, wall: 18, things: [['music', 8, 8]] },
};

export function paintPiece(r: Rect, kind: FurnitureKind, room: RoomStyle) {
  const { w, h, wall, things } = PIECES[kind];
  // Walls and floors are made of whole tiles, which can be larger than the picture.
  const inside = (top: number, bottom: number): Rect => (color, x, y, pw, ph) => {
    const wide = Math.min(pw, w - x), high = Math.min(ph, bottom - top - y);
    if (wide > 0 && high > 0) r(color, x, top + y, wide, high);
  };
  WALL_PAINT[room.wall](inside(0, wall), w, wall);
  if (h > wall) FLOOR_PAINT[room.floor](inside(wall, h), w, h - wall);
  const extra = { books: roomBooks([]), todos: roomTodos([]), bible: roomBible({ bible: [], prayers: [] }), room, player: playerAt(false), lights: { ceiling: 1, lamp: 1, bedlamp: 1, desklamp: 1 }, now: 0 };
  for (const [name, x, y] of things) furniture[name](r, x, y, extra);
}
