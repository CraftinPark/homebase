import { describe, expect, it } from 'vitest';
import {
  COLORS, Walker, paintWorld, addGoal, changeGoal, createStore, deleteBook, emptyData, goalProgress, logWeight, parseBackup, saveBook,
  ROOMS, THINGS, dirTo, findPath, setWeightGoal, shelves, skyAt, walkable, weightSummary,
  usableThings, weekStart, weeklyAverages, weightScale,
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
    expect(weightSummary(d)).toMatchObject({ average: '180.0 lb', toGoal: '−10.0 lb to your goal of 170.0 lb' });
  });
  it('averages by week, from Monday to Sunday', () => {
    expect(['2026-12-21', '2026-12-27', '2026-12-28', '2027-01-01'].map(weekStart))
      .toEqual(['2026-12-21', '2026-12-21', '2026-12-28', '2026-12-28']);
    let d = emptyData();
    for (const [date, kg] of [['2026-12-14', 80], ['2026-12-20', 81], ['2026-12-21', 79], ['2026-12-23', 80]] as const) {
      d = logWeight(d, date, kg);
    }
    expect(weeklyAverages(d.weights)).toEqual([
      { start: '2026-12-14', kg: 80.5, days: 2 }, { start: '2026-12-21', kg: 79.5, days: 2 },
    ]);
    expect(weightSummary(d, '2026-12-24')).toEqual({
      title: 'This week', average: '79.5 kg', days: 2, change: '−1.0 kg from the week before', toGoal: null,
    });
    expect(weightSummary(d, '2027-01-04')!.title).toBe('Week of 2026-12-21');
  });
  it('makes a chart scale with round steps', () => {
    expect(weightScale([78.2, 82], 'kg')).toEqual({ lo: 78, hi: 82, ticks: [78, 79, 80, 81, 82] });
    expect(weightScale([80], 'kg').hi).toBeGreaterThan(80);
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

describe('world', () => {
  // Runs the walker for this long and lists the pages it showed on the way.
  let now = 0;
  function walk(w: Walker, ms = 10_000) {
    const pages = [w.page];
    for (const end = now + ms; now < end; now += 16) {
      w.update(now);
      if (w.page !== pages[pages.length - 1]) pages.push(w.page);
    }
    return pages;
  }
  it('walks through the doors into other rooms', () => {
    const w = new Walker();
    w.press('left');
    expect(walk(w)).toEqual(['home', 'books']);
    expect(w.col).toBe(5); // stopped by the side table
    w.release('left');
    w.press('right');
    expect(walk(w, 15_000)).toEqual(['books', 'home', 'health']);
  });
  it('shows the room it is sent to at once, not those on the way', () => {
    const w = new Walker('books');
    w.goTo('health');
    expect(walk(w)).toEqual(['health']);
    expect([w.col, w.row]).toEqual(ROOMS.find(r => r.page === 'health')!.spot);
  });
  it('shows the room it is in when the walk is interrupted', () => {
    const w = new Walker('books');
    w.goTo('health');
    walk(w, 300);
    w.press('down');
    expect(w.page).toBe('books');
  });
  it('walks up to tapped furniture', () => {
    const w = new Walker();
    const bed = THINGS.find(t => t.name === 'bed')!;
    w.tapTile(bed.col, bed.row);
    walk(w);
    expect(dirTo(w.col, w.row, bed)).toBeDefined();
  });
  it('steers around a corner and stops when let go', () => {
    const w = new Walker('health');
    w.steer(-200, 40);
    expect(walk(w)).toContain('home');
    w.letGo();
    const { col, row } = w;
    walk(w, 1000);
    expect([w.col, w.row]).toEqual([col, row]);
  });
  it('walks through all frames in order, then stands', () => {
    const w = new Walker();
    const frames: number[] = [];
    w.press('down');
    for (let t = 0; t < 450; t += 5) {
      w.update(t);
      const { frame } = w.view(t);
      if (frame !== frames[frames.length - 1]) frames.push(frame);
    }
    expect([...frames].sort((a, b) => a - b)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    w.release('down');
    w.update(1000);
    expect(w.view(1000)).toMatchObject({ frame: 0, moving: false });
  });
  it('has a complete picture for every frame and direction', () => {
    for (const dir of ['up', 'down', 'left', 'right'] as const) for (let frame = 0; frame <= 12; frame++) {
      const rows: string[] = [];
      paintWorld({ rect: () => {}, sprite: image => { rows.push(...image); } }, {
        hero: { x: 300, y: 112, dir, frame, moving: frame > 0 }, sky: skyAt(new Date()), date: new Date(),
        booksRead: 0, weeks: [], now: 0, calm: false,
      });
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        expect(row).toHaveLength(20);
        for (const ch of row) expect(ch === '.' || ch in COLORS).toBe(true);
      }
    }
  });
  it('opens a tapped object on arrival, once', () => {
    for (const thing of THINGS.filter(t => t.opens)) {
      const w = new Walker();
      w.tapTile(thing.col, thing.row);
      const opened = [];
      for (let t = 0; t < 10_000; t += 16) opened.push(w.update(t));
      expect(opened.filter(Boolean)).toEqual([thing.opens]);
      expect(w.facing()).toBe(thing.opens);
    }
  });
  it('marks one object per view in the room', () => {
    expect(usableThings('books', 10, 5).map(t => [t.opens, t.col])).toEqual([['shelf', 9]]);
    expect(usableThings('health', 31, 7).map(t => t.opens).sort()).toEqual(['chart', 'goals', 'scale']);
  });
  it('can reach every room and piece of furniture', () => {
    const [c, r] = ROOMS[1].spot;
    for (const { spot } of ROOMS) {
      expect(walkable(...spot)).toBe(true);
      expect(findPath(c, r, (pc, pr) => pc === spot[0] && pr === spot[1])).not.toBeNull();
    }
    for (const t of THINGS) expect(findPath(c, r, (pc, pr) => dirTo(pc, pr, t) !== undefined)).not.toBeNull();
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
