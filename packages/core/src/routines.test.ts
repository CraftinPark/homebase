import { describe, expect, it } from 'vitest';
import { SUNRISE, deleteRoutine, emptyData, formatLength, formatTimes, lastBegun, parseBackup, readRoutine, saveRoutine, stepAt, stepLengths, upgrade } from './index';

// Copied from a document: two empty lines above each list, three between steps, and one stray bullet.
const TEXT = `Get Up - 5:45am-6:00am


Stretch
Water

\u00a0

Leave the house.

\u00a0

Swim 7:00 - 8:00am

\u00a0

Focus 8:30am-3pm

\u00a0

Go home.

\u00a0

Evening - 9:30pm


Read 20 pages
Dinner, Lunch too(?)

  •    ⁃  Lights off`;

describe('routines', () => {
  it('reads a pasted routine', () => {
    expect(readRoutine(TEXT).map(s => [s.title, formatTimes(s), s.details])).toEqual([
      ['Get Up', '5:45am - 6:00am', ['Stretch', 'Water']],
      ['Leave the house.', '', []],
      ['Swim', '7:00am - 8:00am', []],
      ['Focus', '8:30am - 3:00pm', []],
      ['Go home.', '', []],
      ['Evening', '9:30pm', ['Read 20 pages', 'Dinner, Lunch too(?)', 'Lights off']],
    ]);
  });
  it('understands other ways to write times', () => {
    const times = (line: string) => readRoutine(line).map(s => `${s.title}|${formatTimes(s)}`)[0];
    expect(times('11:00 - 1:00pm Lunch')).toBe('Lunch|11:00am - 1:00pm');
    expect(times('Run (6 a.m.)')).toBe('Run|6:00am');
    expect(times('Dinner 17:30–18:15')).toBe('Dinner|5:30pm - 6:15pm');
    expect(times('Sleep 10-11pm')).toBe('Sleep|10:00pm - 11:00pm');
    for (const line of ['Read 20 pages', '3 sets of 10', 'Walk 5 miles', 'At 25:00', '2 a day']) expect(times(line)).toBe(`${line}|`);
  });
  it('knows the step of the moment', () => {
    const steps = readRoutine(TEXT), at = (h: number, m = 0) => steps[stepAt(steps, h * 60 + m)]?.title;
    expect([at(5, 50), at(6, 0), at(7, 30), at(14, 59), at(15), at(22), at(23)]).toEqual(['Get Up', undefined, 'Swim', 'Focus', undefined, 'Evening', undefined]);
    expect(stepAt(readRoutine('Sleep 10pm-6am'), 120)).toBe(0);
  });
  it('starts its day at 4, so that a bedtime after midnight comes last', () => {
    const step = (title: string, start: number) => ({ title, start, end: null, details: [] });
    const [{ steps }] = saveRoutine(emptyData(), { name: '', steps: [step('Bed', 30), step('Read', 23 * 60), step('Get up', 7 * 60)] }).routines;
    expect(steps.map(s => s.title)).toEqual(['Get up', 'Read', 'Bed']);
    expect([lastBegun(steps, 6 * 60), lastBegun(steps, 12 * 60), lastBegun(steps, 45)]).toEqual([-1, 0, 2]);
    expect([stepAt(steps, 10), stepAt(steps, 45), stepAt(steps, 100)]).toEqual([1, 2, -1]);
  });
  it('turns routines kept as text into steps, and gives a step between two others the time between them', () => {
    const old = { routines: [{ id: 'a', name: 'Weekdays', text: TEXT }] } as never;
    const d = upgrade(old), [{ steps }] = d.routines;
    expect(steps.map(s => [s.title, formatTimes(s)])).toEqual([
      ['Get Up', '5:45am - 6:00am'], ['Leave the house.', '6:00am - 7:00am'], ['Swim', '7:00am - 8:00am'], ['Focus', '8:30am - 3:00pm'],
      ['Go home.', '3:00pm - 9:30pm'], ['Evening', '9:30pm'],
    ]);
    expect(steps[0].details).toEqual(['Stretch', 'Water']);
    expect('text' in d.routines[0]).toBe(false);
    expect(upgrade(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(upgrade({ routines: [{ id: 'b', steps: [{ title: 'x', start: 9999, end: 5 }, 7] }, 3] } as never).routines).toEqual([{ id: 'b', name: '', steps: [{ title: 'x', start: null, end: null, details: [] }] }]);
  });
  it('is saved, changed, deleted, and part of backups', () => {
    const steps = [{ title: ' Run at 5pm ', start: 420, end: 420, details: [' Shoes ', ''] }, { title: ' ', start: 1, end: null, details: [] }];
    let d = saveRoutine(emptyData(), { name: ' ', steps });
    const { id } = d.routines[0];
    expect(d.routines[0].name).toBe('My routine');
    d = saveRoutine(d, { name: 'Weekdays', steps }, id);
    expect(d.routines).toEqual([{ id, name: 'Weekdays', steps: [{ title: 'Run at 5pm', start: 420, end: null, details: ['Shoes'] }] }]);
    expect(saveRoutine(d, { name: 'Empty', steps: [] })).toBe(d);
    expect(parseBackup(JSON.stringify(d)).routines).toEqual(d.routines);
    expect(parseBackup('{"books":[],"weights":[],"goals":[]}').routines).toEqual([]);
    expect(deleteRoutine(d, id).routines).toEqual([]);
  });
  it('has a whole picture', () => {
    expect(new Set(SUNRISE.rows.map(r => r.length)).size).toBe(1);
  });

  it('knows how long steps take, and what is free between them', () => {
    const lengths = (text: string) => stepLengths(readRoutine(text)).map(l => [l.length, l.free]);
    expect(lengths('Eat 6:30am\n\nSwim 7am-8am\n\nWork 8:30am-3pm\n\nRead 9pm')).toEqual([[30, 0], [60, 30], [390, 360], [60, 0]]);
    expect(lengths('Out 10pm-1am\n\nSleep 1:30am-6am')).toEqual([[180, 30], [270, 0]]); // over midnight
    expect(lengths('Work 9am-5pm\n\nRest\n\nEat 6pm-7pm')).toEqual([[480, 0], [0, 0], [60, 0]]);
    expect([390, 60, 45, 0].map(formatLength)).toEqual(['6h 30m', '1h', '45m', '0m']);
  });
});
