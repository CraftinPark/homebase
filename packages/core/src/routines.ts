import { newId, type Data, type Routine } from './data';
import type { Art } from './library';

// A routine is only there to look at: nothing to tick off, and no streaks.
export interface Step { title: string; start: number | null; end: number | null; details: string[] } // minutes from midnight

// Reading a routine from text, as they were written at first.
const TIME = String.raw`(\d{1,2})(?::(\d\d))?(?:\s*([ap])\.?m\b\.?)?`;
const TIMES = new RegExp(String.raw`(?<![\d:])${TIME}(?:\s*(?:-|–|—|to)\s*${TIME})?(?![\d:])`, 'gi');
const BULLET = /^(?:[•◦▪‣⁃·*–—-]\s*)+(?=\S)/;

function minutes(hour: string, minute = '0', half = ''): number | null {
  const h = Number(hour), m = Number(minute);
  if (m > 59 || h > (half ? 12 : 23) || (half && h === 0)) return null;
  return (half ? h % 12 + (half.toLowerCase() === 'p' ? 12 : 0) : h) * 60 + m;
}

// Such as "Lunch - 12:00pm-1:00pm". A number alone, as in "Read 20 pages", is not a time.
function readTimes(line: string): Step | null {
  for (const match of line.matchAll(TIMES)) {
    const [all, h1, m1, half1, h2, m2, half2] = match;
    if (!m1 && !half1 && !(h2 && half2)) continue;
    const end = h2 && (m2 || half2) ? minutes(h2, m2, half2) : null;
    let start = minutes(h1, m1, half1);
    if (!half1 && half2 && end !== null) {
      // 7:00 - 8:00am starts in the morning, and so does 11:00 - 1:00pm.
      const same = minutes(h1, m1, half2);
      start = same !== null && same <= end ? same : minutes(h1, m1, 'a');
    }
    if (start === null || (h2 && end === null)) continue;
    const title = `${line.slice(0, match.index)} ${line.slice(match.index + all.length)}`.replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').replace(/^[\s:,–—-]+|[\s:,–—(-]+$/g, '');
    return { title, start, end, details: [] };
  }
  return null;
}

// A line with a time starts a step, and the lines under it are its details. A line without one is a step of its own after an
// empty line, unless it has a bullet. Lists copied from a document have two empty lines above them.
export function readRoutine(text: string): Step[] {
  const steps: Step[] = [];
  let gap = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) {
      gap++;
      continue;
    }
    const last = steps[steps.length - 1], plain = line.replace(BULLET, ''), bullet = plain !== line;
    const timed = bullet ? null : readTimes(line);
    const isDetail = last && !timed && (bullet || gap === 0 || (gap === 2 && last.start !== null && last.details.length === 0));
    if (isDetail) last.details.push(plain);
    else steps.push(timed ?? { title: plain, start: null, end: null, details: [] });
    gap = 0;
  }
  return steps;
}

export function formatTime(time: number): string {
  const h = Math.floor(time / 60);
  return `${h % 12 || 12}:${String(time % 60).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
}
export const formatTimes = ({ start, end }: Step) =>
  (start === null ? '' : end === null ? formatTime(start) : `${formatTime(start)} - ${formatTime(end)}`);

// The day of a routine starts at 4 in the morning, so that going to bed after midnight comes last.
const DAY = 24 * 60;
export const intoDay = (time: number) => (time - 4 * 60 + DAY) % DAY;

// When a step with a start is over. One without an end lasts until the next, and the last one an hour.
const endOf = (steps: Step[], i: number) =>
  steps[i].end ?? steps.slice(i + 1).find(s => s.start !== null)?.start ?? (steps[i].start! + 60) % DAY;

// The step for this time of day, or -1.
export function stepAt(steps: Step[], time: number): number {
  return steps.findIndex(({ start }, i) => {
    if (start === null) return false;
    const until = endOf(steps, i);
    return until < start ? time >= start || time < until : time >= start && time < until; // over midnight
  });
}
// How many minutes each step takes, 0 without a time, and how many are free between it and the next.
export const stepLengths = (steps: Step[]) => steps.map(({ start }, i) => {
  if (start === null) return { length: 0, free: 0 };
  const until = endOf(steps, i), next = steps[i + 1]?.start ?? null;
  return { length: (until - start + DAY) % DAY, free: next === null ? 0 : Math.max(0, intoDay(next) - intoDay(until)) };
});

export function formatLength(minutes: number): string {
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return [h && `${h}h`, (m || !h) && `${m}m`].filter(Boolean).join(' ');
}

// The last step that has begun today, or -1.
export const lastBegun = (steps: Step[], time: number) =>
  steps.reduce((last, s, i) => (s.start !== null && intoDay(s.start) <= intoDay(time) ? i : last), -1);

// A step without a time that comes right after one with an end fills the gap up to the next.
const fillGaps = (steps: Step[]): Step[] => steps.map((step, i) => {
  const before = steps[i - 1]?.end ?? null, after = steps[i + 1]?.start ?? null;
  if (step.start !== null || before === null) return step;
  return { ...step, start: before, end: after !== null && intoDay(after) > intoDay(before) ? after : null };
});

const isTime = (time: unknown): time is number => Number.isInteger(time) && (time as number) >= 0 && (time as number) < DAY;
function cleanSteps(steps: unknown): Step[] {
  if (!Array.isArray(steps)) return [];
  return steps.filter(s => typeof s?.title === 'string').map(({ title, start, end, details }) => ({
    title, start: isTime(start) ? start : null, end: isTime(start) && isTime(end) && end !== start ? end : null,
    details: Array.isArray(details) ? details.filter(d => typeof d === 'string') : [],
  }));
}
// Routines used to be kept as text.
export const cleanRoutines = (routines: unknown): Routine[] => (Array.isArray(routines) ? routines : []).filter(r => typeof r?.id === 'string')
  .map(({ id, name, steps, text }) => ({ id, name: name ?? '', steps: steps || typeof text !== 'string' ? cleanSteps(steps) : fillGaps(readRoutine(text)) }));

// Adds a routine, or replaces the one with this id. Its steps go in the order of their times.
export function saveRoutine(data: Data, input: { name: string; steps: Step[] }, id?: string): Data {
  const steps = cleanSteps(input.steps.map(s => ({ ...s, title: s.title.trim(), details: s.details.map(d => d.trim()).filter(Boolean) }))).filter(s => s.title);
  if (!steps.length) return data;
  if (steps.every(s => s.start !== null)) steps.sort((a, b) => intoDay(a.start!) - intoDay(b.start!));
  const routine = { id: id ?? newId(), name: input.name.trim() || 'My routine', steps };
  return { ...data, routines: id ? data.routines.map(r => (r.id === id ? routine : r)) : [...data.routines, routine] };
}

export const deleteRoutine = (data: Data, id: string): Data => ({ ...data, routines: data.routines.filter(r => r.id !== id) });

// The rising sun of the title.
export const SUNRISE: Art = {
  rows: [
    '.........yy.........', '.........yy.........', '...yy..........yy...', '...yyy........yyy...', '....yy..oooo..yy....', '......ooYYYYoo......',
    '.....oYYwwYYYYo.....', '....oYYwYYYYYYYo....', '.yy.oYYYYYYYYYYo.yy.', '.yy.oYYYYYYYYYRo.yy.', '....oYYYYYYYYRRo....', 'oooooooooooooooooooo',
    'oggggGgggggGggggggGo', '.oooooooooooooooooo.',
  ],
  colors: { o: '#3a2030', y: '#ffd05e', Y: '#ffb347', w: '#fff0b8', R: '#f0874a', g: '#7fae6a', G: '#5d8f4c' },
};
