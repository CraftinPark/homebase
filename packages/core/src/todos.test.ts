import { describe, expect, it } from 'vitest';
import {
  BOARD_H, BOARD_W, NOTE_COLORS, noteColor, roomTodos, addSteps, addTodos, changeStep, changeTodo, deleteStep, deleteTodo, emptyData, finishTodo, linesOf, parseBackup, reopenTodo, sortTodos, stepsDone, upgrade,
} from './index';

describe('to-dos', () => {
  it('takes pasted lists apart', () => {
    expect(linesOf('- one\r\n\n  * two\n[ ] three\n- [x] four\n  \nfive-six\n')).toEqual(['one', 'two', 'three', 'four', 'five-six']);
    expect(addTodos(emptyData(), ' \n ').todos).toEqual([]);
  });
  it('makes lines with a dash the steps of the line above them', () => {
    const { todos } = addTodos(emptyData(), 'Fix the bike\n\n- Tires\n- Brakes\n\nPlan a trip\nCall home\n- Ask about spring');
    expect(todos.map(t => [t.title, t.steps.map(s => s.title)])).toEqual([
      ['Fix the bike', ['Tires', 'Brakes']], ['Plan a trip', []], ['Call home', ['Ask about spring']],
    ]);
    expect(addTodos(emptyData(), '- One\n- Two').todos.map(t => t.title)).toEqual(['One', 'Two']);
  });
  it('adds, changes, finishes and deletes', () => {
    let d = addTodos(emptyData(), 'Plan a trip\nFix the bike');
    const [trip, bike] = d.todos;
    d = addSteps(d, trip.id, 'Tickets\nHotel\nBags');
    const [tickets, hotel] = d.todos[0].steps;
    d = changeStep(d, trip.id, tickets.id, { done: true });
    d = deleteStep(d, trip.id, hotel.id);
    d = changeTodo(d, trip.id, { notes: 'In spring' });
    expect(d.todos[0].steps.map(s => [s.title, s.done])).toEqual([['Tickets', true], ['Bags', false]]);
    expect(stepsDone(d.todos[0])).toBe(1);
    expect(d.todos[1]).toEqual(bike);
    d = finishTodo(finishTodo(d, trip.id, '2026-12-24'), bike.id, '2026-12-25');
    expect(sortTodos(d.todos).finished.map(t => t.title)).toEqual(['Fix the bike', 'Plan a trip']);
    d = reopenTodo(d, trip.id);
    expect(sortTodos(d.todos).open).toEqual([{ ...d.todos[0], notes: 'In spring', finished: '' }]);
    expect(stepsDone(d.todos[0])).toBe(1);
    expect(deleteTodo(d, trip.id).todos.map(t => t.title)).toEqual(['Fix the bike']);
  });
  it('shows each open one on the board in the room, and the finished ones on a pile', () => {
    for (const finished of [0, 1, 9]) for (let open = 0; open <= 30; open++) {
      let d = addTodos(emptyData(), Array.from({ length: open + finished }, (_, i) => `to-do ${i}`).join('\n'));
      for (const t of d.todos.slice(open)) d = finishTodo(d, t.id, '2026-12-26');
      const { notes, pile } = roomTodos(d.todos);
      expect(notes).toHaveLength(Math.min(open, finished ? notes.length : 28));
      if (open <= 20) expect(notes).toHaveLength(open);
      expect(notes.map(n => n.color)).toEqual(d.todos.slice(0, notes.length).map(noteColor));
      expect(pile).toHaveLength(Math.min(finished, 4));
      const taken = new Set<string>();
      for (const { x, y, w, h } of [...notes, ...(finished ? [{ x: 22, y: 10, w: 10, h: 9 }] : [])]) {
        expect(x >= 2 && y >= 2 && x + w <= BOARD_W - 2 && y + h <= BOARD_H - 2).toBe(true);
        for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) {
          expect(taken.has(`${i},${j}`)).toBe(false);
          taken.add(`${i},${j}`);
        }
      }
    }
  });
  it('puts the one finished last on top of the pile, also on the same day', () => {
    let d = addTodos(emptyData(), 'a\nb\nc');
    d = finishTodo(d, d.todos[2].id, '2026-12-26'); // as saved by older versions
    d = finishTodo(d, d.todos[1].id, '2026-12-26T10:00:00.000Z');
    d = finishTodo(d, d.todos[0].id, '2026-12-26T10:00:01.000Z');
    expect(sortTodos(d.todos).finished.map(t => t.title)).toEqual(['a', 'b', 'c']);
  });
  it('gives each its own color, that stays when others are finished', () => {
    const { todos } = addTodos(emptyData(), 'a\nb\nc\nd');
    expect(new Set(todos.map(noteColor))).toEqual(new Set(NOTE_COLORS));
  });
  it('is in backups, and older ones have none', () => {
    const d = addTodos(emptyData(), 'Fix the bike');
    expect(parseBackup(JSON.stringify(d)).todos).toEqual(d.todos);
    const { todos: _, ...old } = emptyData();
    expect(upgrade(old).todos).toEqual([]);
  });
});
