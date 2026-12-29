import { describe, expect, it } from 'vitest';
import {
  paintSun, sunDirection, sunnyBox, sunnyFloor, type Furnishing,
  roomBible,
  roomTodos, isPartlyRead, armAt, playerAt, stepPlayer, LIGHTS, lightingAt, lightsAt, COLORS, FOOD_DATABASE, MACROS, composeBar, levelsOf, searchFoods, usualFoods, STACK_BOOKS, TABLE_END, TABLE_ROW, TINY_ROW, ROW_BOOKS, bookLook, roomBooks, deleteFood, dietWeek, foodsOn, knownFoods, saveFood, setDietTarget, totalOf, addChapters, chapterProgress, finishBook, rateBook, changeChapter, noteBook, upgrade, Walker, paintTint, topOf, paintWorld, addGoal, changeGoal, createStore, deleteBook, emptyData, goalProgress, logWeight, parseBackup, saveBook,
  START, THINGS, SPACE, WORLD_H, WORLD_W, distance, setWeightGoal, shelves, skyAt, weightSummary,
  weekStart, weeklyAverages, weightScale,
} from './index';
import { paintShadows, paintStanding, shadowSources } from './room/shadows';
import { decor } from './room/sprites';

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
    expect(d.books).toEqual([{ ...book, id, status: 'want', finished: '', rating: 0, chapters: [], notes: '' }]);
    expect(deleteBook(d, id).books).toEqual([]);
  });
  it('keeps chapters and ratings', () => {
    let d = saveBook(emptyData(), { ...book, status: 'reading' });
    const { id } = d.books[0];
    d = addChapters(addChapters(d, id, 'Prologue'), id, '', 2);
    expect(d.books[0].chapters.map(c => c.title)).toEqual(['Prologue', 'Chapter 2', 'Chapter 3']);
    d = changeChapter(d, id, d.books[0].chapters[0].id, { done: true, notes: 'Spice' });
    d = noteBook(d, id, 'Read again');
    d = saveBook(rateBook(d, id, 4), { ...book, title: 'Dune II', rating: 4 }, id);
    expect(d.books[0].notes).toBe('Read again');
    expect(d.books[0].chapters.map(c => c.notes)).toEqual(['Spice', '', '']);
    expect(chapterProgress(d.books[0])).toMatchObject({ done: 1, total: 3 });
    expect(finishBook(d, id, '2026-12-25').books[0]).toMatchObject({ title: 'Dune II', status: 'read', finished: '2026-12-25', rating: 4 });
  });
  it('can be read without finishing all chapters', () => {
    let d = saveBook(emptyData(), { ...book, status: 'reading' });
    const { id } = d.books[0];
    d = addChapters(d, id, '', 3);
    expect(isPartlyRead(finishBook(d, id).books[0])).toBe(false); // nobody kept track
    d = changeChapter(d, id, d.books[0].chapters[0].id, { done: true });
    expect(isPartlyRead(d.books[0])).toBe(false); // still reading
    d = finishBook(d, id, '2026-12-25');
    expect(isPartlyRead(d.books[0])).toBe(true);
    expect(d.books[0]).toMatchObject({ status: 'read', finished: '2026-12-25' });
    for (const c of d.books[0].chapters) d = changeChapter(d, id, c.id, { done: true });
    expect(isPartlyRead(d.books[0])).toBe(false);
  });
  it('reads books saved before there were chapters or notes', () => {
    const old = { books: [{ ...book, id: 'a' }] } as unknown as Parameters<typeof upgrade>[0];
    expect(upgrade(old).books[0]).toMatchObject({ chapters: [], notes: '' });
    const chapters = { books: [{ ...book, id: 'a', chapters: [{ id: 'c', title: 'One', done: true }] }] } as unknown as typeof old;
    expect(upgrade(chapters).books[0].chapters).toEqual([{ id: 'c', title: 'One', done: true, notes: '' }]);
  });
  it('puts books read on the shelf in the room, and on the table those being read, with those to read beside them', () => {
    let d = emptyData();
    for (const status of ['reading', 'want', 'read'] as const) d = saveBook(d, { ...book, status });
    const { shelf, table, stacks } = roomBooks(d.books);
    expect(table.map(b => b.base)).toEqual([bookLook(d.books[0]).base]);
    expect(stacks.map(s => s.map(b => b.base))).toEqual([[bookLook(d.books[1]).base]]);
    expect(shelf.map(r => r.map(b => b.base))).toEqual([[bookLook(d.books[2]).base], [], []]);
    for (let i = 0; i < 100; i++) for (const status of ['reading', 'want', 'read'] as const) d = saveBook(d, { ...book, status });
    const full = roomBooks(d.books);
    expect(full.stacks.map(s => s.length)).toEqual([STACK_BOOKS]);
    const end = full.table[full.table.length - 1];
    expect(end.x + end.w + TABLE_END).toBeLessThanOrEqual(full.stacks[0][0].x);
    const toRead = roomBooks(d.books.filter(b => b.status === 'want'));
    expect(toRead.stacks.map(s => s.length)).toEqual([STACK_BOOKS, STACK_BOOKS, STACK_BOOKS]);
    expect(full.shelf.map(r => r.length)).toEqual([ROW_BOOKS, ROW_BOOKS, ROW_BOOKS]);
    for (const [row, space] of [[full.table, TABLE_ROW], ...full.shelf.map(r => [r, TINY_ROW] as const)] as const) {
      expect(row.length).toBeGreaterThan(3);
      for (const b of row) expect(b.x + b.w).toBeLessThanOrEqual(space);
    }
  });
  it('ignores a book without a title', () => {
    expect(saveBook(emptyData(), { ...book, title: '  ' }).books).toEqual([]);
  });
  it('puts the latest finished first', () => {
    let d = saveBook(emptyData(), book);
    d = saveBook(d, { ...book, title: 'Emma', finished: '2026-12-01' });
    expect(shelves(d.books).find(s => s.status === 'read')!.books.map(b => b.title)).toEqual(['Emma', 'Dune']);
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

describe('diet', () => {
  const eat = (d: ReturnType<typeof emptyData>, date: string, name: string, kcal: number, protein = 0, carbs = 0, fat = 0) =>
    saveFood(d, { date, name, kcal, protein, carbs, fat });
  it('adds up a day, edits and deletes', () => {
    let d = eat(emptyData(), '2026-12-25', 'Rice', 200, 4.2, 45, 0.4);
    d = eat(d, '2026-12-25', 'Eggs', 0, 12, 1, 10); // calories from the macros
    d = eat(d, '2026-12-24', 'Cake', 400);
    const day = foodsOn(d.foods, '2026-12-25');
    expect(totalOf(day)).toEqual({ kcal: 342, protein: 16.2, carbs: 46, fat: 10.4 });
    d = saveFood(d, { ...day[0], kcal: 300 }, day[0].id);
    expect(totalOf(foodsOn(d.foods, '2026-12-25')).kcal).toBe(442);
    expect(deleteFood(d, day[1].id).foods.map(f => f.name)).toEqual(['Rice', 'Cake']);
  });
  it('averages only the tracked days of the week', () => {
    let d = eat(emptyData(), '2026-12-21', 'A', 2000, 100);
    d = eat(d, '2026-12-23', 'B', 1000, 50);
    d = eat(d, '2026-12-20', 'Sunday before', 9000);
    expect(dietWeek(d.foods, '2026-12-25')).toMatchObject({ tracked: 2, average: { kcal: 1500, protein: 75 } });
  });
  it('remembers the latest version of a food', () => {
    const d = eat(eat(emptyData(), '2026-12-01', 'Rice', 200), '2026-12-02', 'rice', 250);
    expect(knownFoods(d.foods).map(f => f.kcal)).toEqual([250]);
  });
  it('multiplies servings, and remembers one', () => {
    const input = { date: '2026-12-25', name: 'Protein powder', kcal: 120, protein: 24, carbs: 3, fat: 1.5 };
    let d = eat(saveFood(emptyData(), { ...input, servings: 2 }), '2026-12-25', 'Rice', 300);
    expect(d.foods[0]).toMatchObject({ kcal: 240, protein: 48, servings: 2 });
    d = saveFood(d, { ...usualFoods(d.foods).find(f => f.name === 'Protein powder')!, date: '2026-12-26' });
    expect(d.foods[2]).toMatchObject({ kcal: 240, date: '2026-12-26', servings: 2 });
    expect(usualFoods(d.foods)[0]).toMatchObject({ name: 'Protein powder', kcal: 120, count: 2 });
  });
  it('finds foods in spite of spelling, yours first', () => {
    const first = (query: string, foods = emptyData().foods) => searchFoods(query, foods)[0]?.name;
    for (const typed of ['Alio Olio', 'aglio olio', 'aglio e olio', '알리오올리오']) expect(first(typed)).toBe('Aglio e olio');
    expect(first('spagetti bolognaise')).toBe('Spaghetti bolognese');
    expect(first('kimchi jigae')).toBe('Kimchi stew');
    expect(first('김치찌개')).toBe('Kimchi stew');
    expect(first('rice')).toBe('White rice');
    expect(first('xqzw')).toBeUndefined();
    const mine = eat(emptyData(), '2026-12-25', 'Protein powder', 110, 25).foods;
    expect(searchFoods('protein', mine)[0]).toMatchObject({ name: 'Protein powder', kcal: 110, yours: true });
    expect(searchFoods('protein powder', mine).filter(f => f.name === 'Protein powder')).toHaveLength(1);
  });
  it('has a database with sound numbers', () => {
    const alcohol = ['Beer', 'Red wine', 'Soju', 'Makgeolli', 'Whisky', 'Cocktail'];
    const wrong = FOOD_DATABASE.filter(f => !alcohol.includes(f.name)).filter(f => {
      const kcal = MACROS.reduce((sum, m) => sum + f[m.id] * m.kcal, 0);
      return !(Math.abs(kcal - f.kcal) <= Math.max(20, f.kcal * 0.1));
    });
    expect(wrong.map(f => f.name)).toEqual([]);
    expect(new Set(FOOD_DATABASE.map(f => f.name)).size).toBe(FOOD_DATABASE.length);
  });
  it('works out target calories and reads data saved before there was a diet', () => {
    expect(setDietTarget(emptyData(), { kcal: 0, protein: 150, carbs: 200, fat: 60 }).dietTarget!.kcal).toBe(1940);
    expect(upgrade({ books: [] })).toMatchObject({ foods: [], dietTarget: null });
  });
});

describe('music', () => {
  it('tells bass, mid and high apart', () => {
    const tone = (hz: number) => levelsOf(Array.from({ length: 1024 }, (_, i) => (i === Math.round(hz / 20) ? 0 : -120)), 20);
    expect(tone(80)).toEqual([1, 0, 0]);
    expect(tone(600)).toEqual([0, 1, 0]);
    expect(tone(5000)).toEqual([0, 0, 1]);
    expect(levelsOf(new Array(1024).fill(-Infinity), 20)).toEqual([0, 0, 0]);
  });
  it('keeps every note inside its bar', () => {
    for (let bar = 0; bar < 200; bar++) for (const n of composeBar(bar)) {
      expect(n.beat).toBeGreaterThanOrEqual(0);
      expect(n.beat).toBeLessThan(4);
      expect(n.beats).toBeGreaterThan(0);
      expect(Number.isFinite(n.midi) && n.volume > 0 && n.volume <= 1).toBe(true);
    }
  });
  it('has no melody, only a single quiet note now and then', () => {
    for (let bar = 0; bar < 400; bar++) {
      const lead = composeBar(bar).filter(n => n.instrument === 'lead');
      expect(lead.length).toBeLessThanOrEqual(bar % 4 === 3 ? 1 : 0);
      for (const n of lead) expect(n.volume).toBeLessThan(0.25);
    }
  });
});

describe('record player', () => {
  const run = (from: ReturnType<typeof playerAt>, on: boolean, ms: number) => {
    let player = from;
    for (let t = 0; t < ms; t += 16) player = stepPlayer(player, on, [0, 0, 0], 16, false);
    return player;
  };
  it('starts and stops gradually, also when switched halfway', () => {
    const half = run(playerAt(false), true, 750);
    expect(half.power).toBeCloseTo(0.42, 1);
    expect(armAt(half.power)).not.toEqual(armAt(0));
    expect(armAt(half.power)).not.toEqual(armAt(1));
    expect(run(half, false, 100).power).toBeLessThan(half.power);
    expect(run(half, true, 3000).power).toBe(1);
    const stopped = run(half, false, 3000);
    expect(stopped.power).toBe(0);
    expect(run(stopped, false, 500).angle).toBe(stopped.angle);
  });
  it('turns the record only with the needle on it', () => {
    let player = playerAt(false);
    for (const on of [true, false]) for (let t = 0; t < 3000; t += 16) {
      const next = stepPlayer(player, on, [0, 0, 0], 16, false);
      if (next.angle !== player.angle) expect(armAt(Math.max(player.power, next.power))).toEqual(armAt(1));
      player = next;
    }
  });
  it('switches at once and stays still for calm', () => {
    const on = stepPlayer(playerAt(false), true, [0, 0, 0], 16, true);
    expect(on.power).toBe(1);
    expect(stepPlayer(on, true, [0, 0, 0], 500, true)).toEqual(on);
  });
});

describe('world', () => {
  const HERO = { wide: 6, deep: 2 };
  let now = 0;
  function walk(w: Walker, ms = 10_000) {
    for (const end = now + ms; now < end; now += 16) {
      const before = w.at;
      w.update(now);
      if (!SPACE.isFree(w.at, HERO) || distance(before, w.at) > 8) expect.fail(`from ${JSON.stringify(before)} to ${JSON.stringify(w.at)}`);
    }
  }
  it('walks any way, but not through walls and furniture', () => {
    const w = new Walker(), dirs = ['left', 'up', 'right', 'down'] as const;
    let seed = 7;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    for (let i = 0; i < 400; i++) {
      const dir = dirs[Math.floor(random() * 4)];
      if (random() < 0.5) w.press(dir);
      else if (random() < 0.5) w.release(dir);
      else if (random() < 0.5) w.tap({ x: random() * WORLD_W, y: random() * WORLD_H });
      else w.steer(random() * 200 - 100, random() * 200 - 100);
      walk(w, random() * 1500);
    }
  });
  it('walks diagonally with two keys, as fast as straight', () => {
    const far = (...keys: ('up' | 'down' | 'left' | 'right')[]) => {
      const w = new Walker();
      keys.forEach(key => w.press(key));
      walk(w, 400);
      return { x: w.at.x - START.x, y: w.at.y - START.y };
    };
    const straight = far('right'), diagonal = far('right', 'up');
    expect(diagonal.x).toBeCloseTo(-diagonal.y, 5);
    expect(diagonal.x).toBeGreaterThan(10);
    expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(straight.x, 5);
    expect(far('left', 'right').x).toBeCloseTo(straight.x, 5); // the last key counts
  });
  it('walks straight to exactly where you tap', () => {
    for (const to of [{ x: 93.5, y: 141.25 }, { x: 171, y: 87 }]) {
      const w = new Walker(), long = distance(START, to);
      let walked = 0;
      w.tap(to);
      for (const end = now + 5000; now < end; now += 16) {
        const before = w.at;
        w.update(now);
        walked += distance(before, w.at);
      }
      expect(distance(w.at, to)).toBeLessThan(0.01);
      expect(walked).toBeCloseTo(long, 3);
    }
  });
  it('goes around corners that it only just touches', () => {
    const w = new Walker();
    w.at = { x: 51, y: 140 }; // the end of the bed is at 47
    w.press('up');
    walk(w, 2500);
    expect(w.at.y).toBeLessThan(90);
  });
  it('steers towards a point and stops when let go', () => {
    const w = new Walker();
    w.steer(200, 60);
    walk(w);
    expect(w.at.x).toBeGreaterThan(200);
    w.letGo();
    const { at } = w;
    walk(w, 1000);
    expect(w.at).toEqual(at);
    expect(w.view().moving).toBe(false);
  });
  it('walks through all frames in order, then stands', () => {
    const w = new Walker();
    const frames: number[] = [];
    w.press('left');
    for (let t = 0; t < 435; t += 5) {
      w.update(t);
      const { frame } = w.view();
      if (frame && frame !== frames[frames.length - 1]) frames.push(frame);
    }
    expect(frames).toEqual(Array.from({ length: 8 }, (_, i) => i + 1));
    w.release('left');
    w.update(1000);
    expect(w.view()).toMatchObject({ frame: 0, moving: false });
  });
  it('finds a way between any two free points', () => {
    const points = [];
    for (let x = 8; x < WORLD_W; x += 29) for (let y = 52; y < WORLD_H; y += 19) if (SPACE.isFree({ x, y }, HERO)) points.push({ x, y });
    expect(points.length).toBeGreaterThan(30);
    for (const from of points) for (const to of points) {
      const path = SPACE.findPath(from, to, HERO);
      if (!path) expect.fail(`no way from ${JSON.stringify(from)} to ${JSON.stringify(to)}`);
      path.reduce((a, b) => {
        for (let t = 0; t <= 1; t += 0.05) if (!SPACE.isFree({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }, HERO)) expect.fail(`through something near ${JSON.stringify(b)}`);
        return b;
      }, from);
      expect(path[path.length - 1]).toEqual(to);
    }
  });
  it('has a complete picture for every frame and direction', () => {
    for (const dir of ['up', 'down', 'left', 'right'] as const) for (let frame = 0; frame <= 8; frame++) {
      const rows: string[] = [];
      paintWorld({ rect: () => {}, sprite: image => { rows.push(...image); } }, {
        hero: { x: 300, y: 112, dir, frame, moving: frame > 0 }, sky: skyAt(new Date()), date: new Date(), lights: lightsAt(skyAt(new Date())),
        books: roomBooks([]), todos: roomTodos([]), bible: roomBible(emptyData()), room: emptyData().room, look: emptyData().look, bedtime: 0, pets: [], player: { ...playerAt(true), levels: [1, 0.5, 0] }, now: 0, calm: false,
      });
      expect(rows.length).toBeGreaterThan(0);
      for (const row of rows) {
        expect(row).toHaveLength(20);
        for (const ch of row) expect(ch === '.' || ch in COLORS).toBe(true);
      }
    }
  });
  it('keeps the view outside inside the window, and lets it move unless the user prefers calm', () => {
    const view = (hour: number, now: number, calm = false) => {
      const date = new Date(2026, 0, 1, hour), sky = skyAt(date);
      const rects: string[] = [];
      decor.window((color, x, y, w, h) => {
        // Not an expect for each of the many rectangles, which takes seconds.
        if (color.includes('NaN') || !(w > 0 && h > 0 && x >= -2 && x + w <= 46 && y >= 0 && y + h <= 32)) {
          throw new Error(`${hour}:00, ${now}: ${color} ${x},${y} ${w}x${h}`);
        }
        rects.push([color, x, y, w, h].join());
      }, 0, 0, 'rural', sky, calm ? 0 : now);
      return rects.join(' ');
    };
    for (let hour = 0; hour < 24; hour++) {
      for (let now = 0; now < 60_000; now += 700) view(hour, now);
      expect(view(hour, 5000)).not.toBe(view(hour, 25_000));
      expect(view(hour, 5000, true)).toBe(view(hour, 25_000, true));
    }
  });
  it('casts shadows one way, inside the room, that never add up', () => {
    const dark = new Set<string>();
    const add = (_: string, x: number, y: number, w: number, h: number) => {
      expect(x >= 0 && y >= 0 && x + w <= 240 && y + h <= 176 && w > 0 && h > 0).toBe(true);
      for (let i = x; i < x + w; i++) {
        expect(dark.has(`${i},${y}`)).toBe(false);
        dark.add(`${i},${y}`);
      }
    };
    paintShadows(add, 'digital', [{ name: 'ceiling', alpha: 0.3 }]);
    expect(dark.has('30,126')).toBe(true); // below the bed
    expect(dark.has('49,115')).toBe(false); // but not beside it
    expect(dark.has('120,120')).toBe(false);
    const before = dark.size;
    paintStanding(add, { x: 60, y: 62, wide: 11, high: 21 }, 'digital', [{ name: 'ceiling', alpha: 0.3 }]); // half in the shadow of the table
    expect(dark.size).toBeGreaterThan(before);
  });
  it('leaves only a thin line below furniture in plain daylight', () => {
    const cells = new Set<string>();
    paintShadows((_, x, y, w) => { for (let i = 0; i < w; i++) cells.add(`${x + i},${y}`); }, 'digital', [{ name: 'daylight', alpha: 0.1 }]);
    expect([cells.has('20,64'), cells.has('20,66')]).toEqual([true, false]); // below the shelf
    expect([...cells].some(cell => Number(cell.split(',')[1]) < 48)).toBe(false);
  });
  it('casts shadows only from lights that are on, and away from them', () => {
    const toronto = { latitude: 43.7, longitude: -79.4 };
    const newMoon = skyAt(new Date('2026-08-13T05:00Z'), undefined, toronto), fullMoon = skyAt(new Date('2026-12-24T05:00Z'), undefined, toronto);
    const off = { ceiling: false, lamp: false, desklamp: false, bedlamp: false };
    const names = (sky: typeof newMoon, on = {}) => shadowSources(sky, lightsAt(sky, { ...off, ...on })).map(s => s.name);
    expect(names(newMoon)).toEqual([]);
    expect(names(fullMoon)).toEqual(['daylight']);
    expect(names(newMoon, { lamp: true })).toEqual(['lamp']);
    for (const moon of [newMoon, fullMoon]) expect(names(moon, { ceiling: true })).toEqual(['ceiling']);
    // The floor lamp is at (232, 124).
    const middle = (x: number, y: number) => {
      let sum = 0, area = 0;
      paintStanding((_, px, _y, w, h) => { sum += (px + w / 2) * w * h; area += w * h; }, { x, y, wide: 11, high: 21 }, 'digital', [{ name: 'lamp', alpha: 0.4 }]);
      return sum / area;
    };
    expect(middle(200, 124)).toBeLessThan(197);
    const paint: string[] = [];
    paintStanding(color => { paint.push(color); }, { x: 60, y: 150, wide: 11, high: 21 }, 'digital', [{ name: 'lamp', alpha: 0.4 }]);
    expect(paint).toEqual([]); // too far away
  });
  it('keeps the shadow of a walker whole between two pixels', () => {
    const areaAt = (x: number, y: number) => {
      let area = 0;
      paintStanding((_, _x, _y, w, h) => { area += w * h; }, { x, y, wide: 11, high: 21 }, 'digital', [{ name: 'ceiling', alpha: 0.3 }]);
      return area;
    };
    expect(areaAt(120, 130)).toBeGreaterThan(0);
    for (const part of [0.25, 1 / 3, 0.5]) expect(areaAt(120 + part, 130 + part)).toBeCloseTo(areaAt(120, 130), 5);
  });
  it('can reach every piece of furniture, from anywhere', () => {
    for (const thing of THINGS) for (const from of [START, { x: 8, y: 135 }, { x: 230, y: 60 }, { x: 60, y: 172 }]) {
      const w = new Walker(), { hit, use } = thing;
      w.at = from;
      w.tap({ x: hit.x + hit.w / 2, y: hit.y + hit.h / 2 });
      walk(w, 8000);
      const x = Math.max(use.x - w.at.x, 0, w.at.x - use.x - use.w), y = Math.max(use.y - w.at.y, 0, w.at.y - use.y - use.h);
      expect(Math.hypot(x, y), `${thing.name} from ${JSON.stringify(from)}`).toBeLessThan(16);
    }
  });
  it('opens a tapped object on arrival, once', () => {
    for (const thing of THINGS.filter(t => t.opens)) {
      const w = new Walker();
      w.tap({ x: thing.hit.x + thing.hit.w / 2, y: thing.hit.y + thing.hit.h / 2 });
      const opened = [];
      for (let t = 0; t < 10_000; t += 16) opened.push(w.update(t));
      expect(opened.filter(Boolean)).toEqual([thing.opens]);
      expect(w.facing()).toBe(thing.opens);
    }
  });
  it('tints an object, but not the hero in front of it, and finds its top', () => {
    const sky = skyAt(new Date()), lamp = THINGS.find(t => t.name === 'lamp')!;
    const sceneWith = (x: number, y: number) => ({
      hero: { x, y, dir: 'up' as const, frame: 0, moving: false }, sky, date: new Date(), books: roomBooks([]), todos: roomTodos([]), bible: roomBible(emptyData()), room: emptyData().room, look: emptyData().look, bedtime: 0,
      pets: [], player: playerAt(false), lights: lightsAt(sky), now: 0, calm: true,
    });
    const tintWith = (x: number, y: number) => {
      const tint: string[] = [];
      paintTint({ rect: (_, px, py) => { tint.push(`${px},${py}`); }, sprite: () => {} }, lamp, sceneWith(x + 8, y + 13), 0.2);
      return tint;
    };
    const tint = tintWith(0, 128);
    expect(tint).toContain('232,90');
    expect(tint).not.toContain('220,90');
    expect(tintWith(224, 128).length).toBeLessThan(tint.length);
    expect(topOf(lamp, sceneWith(0, 128))).toEqual({ x: 232, y: 88 });
  });
  it('turns every light on and off, by day and by night', () => {
    const names = Object.keys(LIGHTS) as (keyof typeof LIGHTS)[];
    for (const hour of [0, 12]) {
      const sky = skyAt(new Date(2026, 0, 1, hour));
      expect(lightsAt(sky).lamp > 0).toBe(hour === 0);
      expect(lightsAt(sky).ceiling > 0).toBe(hour === 12);
      for (const name of names) {
        const light = (on: boolean) => {
          const lights = lightsAt(sky, { [name]: on });
          expect(lights[name] > 0).toBe(on);
          return lightingAt(sky, { x: 0, y: 0 }, 0, true, 0, lights);
        };
        expect(light(true)).not.toEqual(light(false));
        expect(THINGS.some(t => t.opens === name)).toBe(true);
      }
    }
  });
  // Which pixels the light through the window falls on, with blocks of solid pixels in the way.
  const SLANTED = { forward: 2, aside: -0.5625 };
  let furniture: Furnishing[] = [];
  const sunOn = (...blocks: { x: number; depth: number; w: number; h: number; up?: number }[]) => {
    const lit = new Set<string>();
    const each = (x: number, y: number, w: number, h: number, use: (cell: string) => void) => {
      for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) use(`${i},${j}`);
    };
    const light = (_: string, x: number, y: number, w: number, h: number) => each(x, y, w, h, cell => lit.add(cell));
    const dark = {
      rect: (_: string, x: number, y: number, w: number, h: number) => each(x, y, w, h, cell => lit.delete(cell)),
      sprite: (image: readonly string[], x: number, y: number) => each(x, y, image[0].length, image.length, cell => lit.delete(cell)),
    };
    paintSun(light, dark, { floor: '#111', body: '#222', edge: '#333' }, SLANTED, blocks.map(({ x, depth, w, h, up = 0 }) => ({
      depth, paint: p => p.sprite(Array<string>(h).fill('o'.repeat(w)), x, depth - up - h + 1, 0, h),
    })), furniture);
    return lit;
  };
  const has = (lit: Set<string>, x: number, y: number) => lit.has(`${x},${y}`);
  it('lets light in through each pane, with the shadows of both bars between', () => {
    const lit = sunOn(), rows = [...lit].map(cell => Number(cell.split(',')[1]));
    const { y: top, h } = sunnyBox(SLANTED);
    expect([Math.min(...rows), Math.max(...rows)]).toEqual([72, top + h - 1]);
    for (let y = 72; y < top + h; y++) {
      const count = Array.from({ length: WORLD_W }, (_, x) => has(lit, x, y)).filter(Boolean).length;
      expect(count).toBe(y >= 96 && y < 100 ? 0 : 38); // two panes, and the bar across that is 2 high
    }
  });
  it('takes the light from the floor behind someone, joined with the shadow of the frame', () => {
    const free = sunOn(), lit = sunOn({ x: 104, depth: 80, w: 10, h: 14 });
    expect([has(free, 98, 104), has(lit, 98, 104)]).toEqual([true, false]);
    expect([has(free, 88, 98), has(lit, 100, 98)]).toEqual([false, false]);
    expect([...free].filter(cell => !lit.has(cell)).every(cell => Number(cell.split(',')[1]) >= 66)).toBe(true);
    // Nobody makes light on the floor where there was none.
    const [x, y] = [104, 80];
    for (const cell of lit) if (!free.has(cell)) expect(cell.split(',').map(Number).every((v, i) => (i ? v > y - 14 && v <= y : v >= x && v < x + 10))).toBe(true);
  });
  it('shines on more of someone the closer they are to the window, and not beside it', () => {
    const on = (depth: number, x = 112) => {
      const lit = sunOn({ x, depth, w: 6, h: 21 });
      return Array.from({ length: 21 }, (_, h) => has(lit, x + 1, depth - h));
    };
    expect(on(54).slice(12, 20)).toEqual(Array(8).fill(true)); // the upper body, right below the window
    expect(on(54).slice(0, 8)).toEqual(Array(8).fill(false)); // but not the legs, which are lower than the window
    expect(on(80)[1]).toBe(true); // the feet, in the light on the floor
    expect(on(140)).not.toContain(true);
    expect(on(80, 200)).not.toContain(true);
  });
  it('takes the light from who stands behind someone else, and from the floor for a cat on the sill', () => {
    const back = { x: 100, depth: 92, w: 8, h: 8 };
    const lit = sunOn(back), shaded = sunOn(back, { x: 96, depth: 80, w: 20, h: 21 });
    expect([has(lit, 103, 88), has(shaded, 103, 88)]).toEqual([true, false]);
    expect(sunOn({ x: 104, depth: 48, w: 9, h: 9, up: 12 }).size).toBeLessThan(sunOn().size);
  });
  it('falls on furniture, which takes it from the floor behind', () => {
    const on = { x: 84, y: 84, w: 12, h: 6 }, pixels: [number, number][] = [];
    for (let x = 84; x < 96; x++) for (let y = 76; y < 90; y++) pixels.push([x, y]);
    const free = sunOn();
    furniture = [{ front: 90, blocks: [{ on, to: 8 }], pixels }];
    const lit = sunOn();
    furniture = [];
    expect(has(lit, 90, 78)).toBe(true); // its top
    expect([has(free, 90, 92), has(lit, 90, 92)]).toEqual([true, false]); // the floor behind it
    expect([...lit].filter(cell => !free.has(cell)).every(cell => pixels.some(p => p.join() === cell))).toBe(true);
  });
  it('comes from where the sun is, at each hour and season', () => {
    const toronto = { latitude: 43.7, longitude: -79.4 };
    const at = (time: string, place = toronto) => sunDirection(skyAt(new Date(time), undefined, place));
    const [morning, noon, evening] = ['2026-12-29T14:00Z', '2026-12-29T17:20Z', '2026-12-29T20:45Z'].map(t => at(t));
    expect(morning.aside).toBeGreaterThan(1);
    expect(Math.abs(noon.aside)).toBeLessThan(0.2);
    expect(evening.aside).toBeLessThan(-1);
    const long = (d: typeof noon) => Math.hypot(d.forward, d.aside);
    expect(long(morning)).toBeGreaterThan(long(noon));
    expect(long(evening)).toBeGreaterThan(long(noon));
    expect(long(noon)).toBeGreaterThan(2 * long(at('2026-06-21T17:20Z'))); // the sun is higher in summer
    expect(at('2026-12-28T20:00Z', { latitude: -36, longitude: 174 }).aside).toBeLessThan(0); // in the south it rises on the right
    for (let hour = 0; hour < 24 * 365; hour += 5) {
      const d = at(new Date(Date.UTC(2026, 0, 1, hour)).toISOString()), box = sunnyBox(d), floor = sunnyFloor(d);
      expect(d.forward).toBeGreaterThan(0.3);
      expect(box.w > 0 && box.h > 0 && box.x + box.w <= WORLD_W && box.y + box.h <= WORLD_H).toBe(true);
      expect([floor.x >= 0, floor.y >= 48, floor.w > 8, floor.h >= 6, floor.x + floor.w <= WORLD_W, floor.y + floor.h <= WORLD_H], JSON.stringify([d, floor])).toEqual(Array(6).fill(true));
    }
  });
  it('is as bright at night as by day with the room light on, and darker at any hour with it off', () => {
    const brightness = (hour: number, ceiling: boolean) => {
      const sky = skyAt(new Date(2026, 0, 1, hour));
      const { ambient } = lightingAt(sky, { x: 0, y: 0 }, 0, true, 0, lightsAt(sky, { ceiling }));
      return [1, 3, 5].reduce((sum, i) => sum + parseInt(ambient.slice(i, i + 2), 16), 0) / 765;
    };
    for (let hour = 0; hour < 24; hour++) {
      expect(brightness(hour, true)).toBeGreaterThan(0.85);
      expect(brightness(hour, false)).toBeLessThan(brightness(hour, true) - 0.1);
    }
    // By day there is still daylight.
    expect(brightness(12, false)).toBeGreaterThan(0.7);
    expect(brightness(0, false)).toBeLessThan(0.5);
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
