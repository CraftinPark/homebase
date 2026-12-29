import { describe, expect, it } from 'vitest';
import {
  CHAPTERS_A_DAY, EARN, addChapters, addSteps, addTodos, changeChapter, changeStep, coinsOf, emptyData, finishBook, finishTodo, getUp, goToSleep, logWeight, reopenTodo,
  rewarded, saveBook, saveFood, setWeightGoal, xpOf, type Data,
} from './index';

const NOW = new Date(2026, 11, 29, 12), TODAY = '2026-12-29';
// Does the changes one after the other, and says what they earned together.
function earns(start: Data, ...changes: ((d: Data) => Data)[]) {
  const end = changes.reduce((d, change) => rewarded(d, change(d), NOW), start);
  return { end, got: [coinsOf(end) - coinsOf(start), xpOf(end) - xpOf(start)] };
}
const food = (date: string, meal?: 'dinner' | 'snack') => (d: Data) => saveFood(d, { date, name: 'Soup', kcal: 300, protein: 1, carbs: 1, fat: 1, meal });

describe('earning', () => {
  it('gives XP for a to-do and coins for its steps, once', () => {
    const start = addTodos(emptyData(), 'Table\n- Chairs'), { id, steps } = start.todos[0];
    const tick = (done: boolean) => (d: Data) => changeStep(d, id, steps[0].id, { done });
    expect(earns(start, tick(true), tick(false), tick(true)).got).toEqual([EARN.step, 0]);
    expect(earns(start, d => finishTodo(d, id), d => reopenTodo(d, id), d => finishTodo(d, id)).got).toEqual([0, EARN.todo]);
    expect(earns(start, d => addSteps(d, id, 'Lamp'), d => addTodos(d, 'More')).got).toEqual([0, 0]);
  });
  it('gives coins for a few chapters a day, and XP for the book', () => {
    const book = { title: 'Dune', author: '', status: 'reading' as const, finished: '', rating: 0 };
    const start = addChapters(saveBook(emptyData(), book), saveBook(emptyData(), book).books[0].id, '', 1);
    const { id } = start.books[0], full = addChapters(start, id, '', 10), { chapters } = full.books[0];
    const read = chapters.map(c => (d: Data) => changeChapter(d, id, c.id, { done: true }));
    expect(earns(full, read[0], d => changeChapter(d, id, chapters[0].id, { done: false }), read[0]).got).toEqual([EARN.chapter, 0]);
    expect(earns(full, ...read).got).toEqual([EARN.chapter * CHAPTERS_A_DAY, 0]);
    expect(earns(full, d => finishBook(d, id, TODAY)).got).toEqual([0, EARN.book]);
    const half = earns(full, ...read.slice(0, chapters.length / 2)).end;
    expect(earns(half, d => finishBook(d, id, TODAY)).got).toEqual([0, Math.round(EARN.book * Math.floor(chapters.length / 2) / chapters.length)]);
    const old = { ...book, status: 'read' as const };
    expect(earns(emptyData(), d => saveBook(d, { ...old, finished: '2020-01-01' })).got).toEqual([0, 0]);
    expect(earns(emptyData(), d => saveBook(d, { ...old, finished: TODAY })).got).toEqual([0, EARN.book]);
  });
  it('gives coins once for each meal, and not for snacks or old days', () => {
    expect(earns(emptyData(), food(TODAY, 'dinner'), food(TODAY, 'dinner'), food(TODAY, 'snack'), food(TODAY)).got).toEqual([EARN.meal, 0]);
    expect(earns(emptyData(), food('2026-12-28', 'dinner'), food('2026-12-20', 'dinner'), food('2026-12-30', 'dinner')).got).toEqual([EARN.meal, 0]);
  });
  it('gives coins for a weigh-in, and XP when the week reaches the goal, from either side', () => {
    for (const [last, week] of [[82, 79.9], [77, 80]]) {
      const start = logWeight(setWeightGoal(emptyData(), 80), '2026-12-22', last);
      expect(earns(start, d => logWeight(d, TODAY, (last + 80) / 2)).got).toEqual([EARN.weighIn, 0]);
      const { end, got } = earns(start, d => logWeight(d, TODAY, week));
      expect(got).toEqual([EARN.weighIn, EARN.goalWeight]);
      expect(earns(end, d => logWeight(d, TODAY, last), d => logWeight(d, TODAY, week)).got).toEqual([0, 0]);
    }
    expect(earns(setWeightGoal(emptyData(), 80), d => logWeight(d, TODAY, 80)).got).toEqual([EARN.weighIn, 0]); // was there from the start
  });
  it('gives coins for getting up with a full battery, once a day', () => {
    const slept = (hours: number) => goToSleep(emptyData(), NOW.getTime() - hours * 3_600_000), up = (d: Data) => getUp(d, NOW.getTime());
    expect(earns(slept(7), up).got).toEqual([EARN.sleep, 0]);
    expect(earns(slept(3), up).got).toEqual([0, 0]);
    expect(earns(earns(slept(7), up).end, d => goToSleep(d, NOW.getTime()), up).got).toEqual([0, 0]);
  });
});
