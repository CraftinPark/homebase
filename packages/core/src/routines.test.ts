import { describe, expect, it } from 'vitest';
import { SUNRISE, deleteRoutine, emptyData, formatTimes, parseBackup, readRoutine, saveRoutine, stepAt, writeRoutine } from './index';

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
  it('stays the same when it is edited again', () => {
    const steps = readRoutine(TEXT);
    expect(readRoutine(writeRoutine(steps))).toEqual(steps);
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
  it('is saved, changed, deleted, and part of backups', () => {
    let d = saveRoutine(emptyData(), { name: ' ', text: TEXT });
    const { id } = d.routines[0];
    d = saveRoutine(d, { name: 'Weekdays', text: 'Get up 7am' }, id);
    expect(d.routines).toEqual([{ id, name: 'Weekdays', text: 'Get up - 7:00am' }]);
    expect(saveRoutine(d, { name: 'Empty', text: ' \n' })).toBe(d);
    expect(parseBackup(JSON.stringify(d)).routines).toEqual(d.routines);
    expect(parseBackup('{"books":[],"weights":[],"goals":[]}').routines).toEqual([]);
    expect(deleteRoutine(d, id).routines).toEqual([]);
  });
  it('has a whole picture', () => {
    expect(new Set(SUNRISE.rows.map(r => r.length)).size).toBe(1);
  });
});
