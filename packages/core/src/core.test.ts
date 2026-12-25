import { describe, expect, it } from 'vitest';
import {
  Walker, addGoal, changeGoal, createStore, deleteBook, emptyData, goalProgress, logWeight, parseBackup, saveBook,
  setWeightGoal, shelves, skyAt, thingAt, walkable, weightSummary,
} from './index';

const book = { title: 'Dune', author: 'Frank Herbert', status: 'read' as const, finished: '2026-11-02', rating: 5 };

describe('store', () => {
  it('saves changes and loads them again', () => {
    let saved: string | null = null;
    const storage = { read: () => saved, write: (text: string) => { saved = text; } };
    let calls = 0;
    const store = createStore(storage);
    store.subscribe(() => calls++);
    store.update(d => saveBook(d, book));
    expect(calls).toBe(1);
    expect(createStore(storage).get().books[0].title).toBe('Dune');
  });
  it('refuses a file that is not a backup', () => {
    expect(() => parseBackup('{"books": 1}')).toThrow();
    expect(() => parseBackup('null')).toThrow();
    expect(parseBackup(JSON.stringify(emptyData()))).toEqual(emptyData());
  });
});

describe('books', () => {
  it('adds, edits and deletes', () => {
    let d = saveBook(emptyData(), book);
    const { id } = d.books[0];
    d = saveBook(d, { ...book, status: 'want' }, id);
    expect(d.books).toEqual([{ ...book, id, status: 'want', finished: '', rating: 0 }]);
    expect(deleteBook(d, id).books).toEqual([]);
  });
  it('ignores a book without a title', () => {
    expect(saveBook(emptyData(), { ...book, title: '  ' }).books).toEqual([]);
  });
  it('puts the latest finished first', () => {
    let d = saveBook(emptyData(), book);
    d = saveBook(d, { ...book, title: 'Emma', finished: '2026-12-01' });
    expect(shelves(d.books)[0].books.map(b => b.title)).toEqual(['Emma', 'Dune']);
  });
});

describe('health', () => {
  it('keeps one weight per day, by date', () => {
    let d = logWeight(emptyData(), '2026-12-02', 80);
    d = logWeight(d, '2026-12-01', 81);
    d = logWeight(d, '2026-12-02', 79);
    expect(d.weights).toEqual([{ date: '2026-12-01', kg: 81 }, { date: '2026-12-02', kg: 79 }]);
  });
  it('converts pounds', () => {
    const d = setWeightGoal(logWeight({ ...emptyData(), unit: 'lb' }, '2026-12-01', 180), 170);
    expect(d.weights[0].kg).toBeCloseTo(81.65, 2);
    expect(weightSummary(d)).toEqual({ latest: '180.0 lb', toGoal: '10.0 lb from your goal of 170.0 lb' });
  });
  it('tracks goals and never goes below zero', () => {
    let d = addGoal(emptyData(), { name: 'Run', target: 2, unit: 'km' });
    const { id } = d.goals[0];
    d = changeGoal(d, id, -1);
    expect(d.goals[0].current).toBe(0);
    d = changeGoal(changeGoal(d, id, 1), id, 1);
    expect(goalProgress(d.goals[0])).toEqual({ done: true, percent: 100, text: '2 of 2 km · ✓ Done' });
  });
});

describe('room', () => {
  function walk(w: Walker) {
    for (let now = 0; now < 10_000; now += 16) {
      const page = w.update(now);
      if (page) return page;
    }
    return null;
  }
  it('walks to tapped furniture and opens its page', () => {
    const w = new Walker();
    w.tapTile(2, 2); // the upper part of the bookshelf
    expect(walk(w)).toBe('books');
    expect(w.facing()).toBe('books');
    w.tapTile(1, 8);
    expect(walk(w)).toBe('health');
  });
  it('never walks through furniture or walls', () => {
    const w = new Walker();
    for (const dir of ['up', 'left', 'down', 'right'] as const) {
      w.press(dir);
      walk(w);
      w.release(dir);
      expect(walkable(w.col, w.row)).toBe(true);
    }
    expect(thingAt(w.col, w.row)).toBeUndefined();
  });
  it('has a sky for every minute of the day', () => {
    for (let m = 0; m < 1440; m++) {
      const sky = skyAt(new Date(2026, 0, 1, 0, m));
      expect(sky.room).toMatch(/^#[0-9a-f]{6}$/);
      expect(sky.dark).toBeGreaterThanOrEqual(0);
      expect(sky.dark).toBeLessThanOrEqual(1);
    }
  });
});
