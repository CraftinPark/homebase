import type { Todo } from '../data';
import { noteColor, sortTodos, type NoteColor } from '../todos';
import type { Box } from './space';
import type { Rect } from './sprites';

// The board in the room, which is in suites.ts, shows the to-dos: a note for each open one, and the finished ones on a pile in the corner.
export const BOARD_W = 34, BOARD_H = 21;

interface TinyNote extends Box { color: NoteColor; lines: { w: number; done: boolean }[]; pin: string }
export interface RoomTodos { notes: TinyNote[]; pile: NoteColor[] } // the pile from the bottom up

const PILE: Box = { x: 22, y: 10, w: 10, h: 9 };
const SHEETS = 4; // a pile doesn't get higher than this
const PINS = ['#e0504f', '#5a8fd0'];
// The more there is to do, the smaller the notes. The last one is for as many as fit.
const SIZES = [{ w: 8, h: 7, columns: 3, rows: 2 }, { w: 5, h: 4, columns: 5, rows: 3 }, { w: 3, h: 3, columns: 7, rows: 4 }];

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function roomTodos(todos: Todo[]): RoomTodos {
  const { open, finished } = sortTodos(todos);
  const layouts = SIZES.map(({ w, h, columns, rows }) => {
    const across = Math.floor(29 / columns), down = Math.floor(17 / rows);
    return Array.from({ length: columns * rows }, (_, i): Box => ({ x: 3 + i % columns * across, y: 3 + Math.floor(i / columns) * down, w, h }))
      .filter(box => !finished.length || !overlaps(box, PILE));
  });
  const places = layouts.find(l => l.length >= open.length) ?? layouts[layouts.length - 1];
  return {
    notes: open.slice(0, places.length).map((todo, i) => {
      const { w, h } = places[i], longest = w - 2;
      // Its title, and below it a line for each step.
      const lines = [{ text: todo.title, done: false }, ...todo.steps.map(s => ({ text: s.title, done: s.done }))]
        .slice(0, Math.floor((h - 1) / 2))
        .map(({ text, done }) => ({ w: Math.max(1, Math.min(longest, Math.ceil(text.length / 3))), done }));
      const color = noteColor(todo);
      return { ...places[i], color, lines, pin: PINS[color === 'yellow' || color === 'green' ? 0 : 1] };
    }),
    pile: finished.slice(0, SHEETS).map(noteColor).reverse(),
  };
}

const PAPER: Record<NoteColor, [paper: string, ink: string, edge: string]> = {
  yellow: ['#fff0b3', '#a88d45', '#d8c27a'], green: ['#cdeedd', '#6a9d86', '#98c4ae'], pink: ['#ffd6d9', '#b97882', '#dba3aa'], blue: ['#d6defc', '#7a87bd', '#a5b0dc'],
};

export function paintNotes(r: Rect, x: number, y: number, { notes, pile }: RoomTodos, shade: string) {
  for (const { x: dx, y: dy, w, h, color, lines, pin } of notes) {
    const [paper, ink, edge] = PAPER[color], left = x + dx, top = y + dy;
    r(shade, left + 1, top + h, w - 1, 1);
    r(paper, left, top, w, h);
    lines.forEach((line, i) => r(line.done ? edge : ink, left + 1, top + 2 + i * 2, line.w, 1));
    r(pin, left + Math.floor(w / 2), top, 1, 1);
  }
  // Finished ones lie on each other, the latest on top with a tick.
  pile.forEach((color, i) => {
    const [paper, , edge] = PAPER[color], left = x + PILE.x + 1 + i % 2, top = y + PILE.y + PILE.h - 6 - i;
    r(edge, left, top, 7, 6);
    r(paper, left, top, 7, 5);
    if (i < pile.length - 1) return;
    for (const [dx, dy] of [[1, 2], [2, 3], [3, 2], [4, 1]]) r('#2f7d5b', left + dx, top + dy, 1, 1);
  });
}
