import { describe, expect, it } from 'vitest';
import {
  addSteps, addTodos, changeStep, changeTodo, deleteStep, deleteTodo, emptyData, finishTodo, linesOf, parseBackup, reopenTodo, sortTodos, stepsDone, upgrade,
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
  it('is in backups, and older ones have none', () => {
    const d = addTodos(emptyData(), 'Fix the bike');
    expect(parseBackup(JSON.stringify(d)).todos).toEqual(d.todos);
    const { todos: _, ...old } = emptyData();
    expect(upgrade(old).todos).toEqual([]);
  });
});
