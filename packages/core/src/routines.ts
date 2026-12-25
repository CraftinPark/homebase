import { newId, type Data } from './data';
import type { Art } from './library';

// A routine is only there to look at: nothing to tick off, and no streaks. It is kept as text, which this file reads.
export interface Step { title: string; start: number | null; end: number | null; details: string[] } // minutes from midnight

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

// The same routine in a tidy form, which reads back as the same steps.
export const writeRoutine = (steps: Step[]) => steps.map(s =>
  [[s.title, formatTimes(s)].filter(Boolean).join(' - '), ...s.details.map(d => `- ${d}`)].join('\n')).join('\n\n');

// The step for this time of day, or -1. One without an end lasts until the next.
export function stepAt(steps: Step[], time: number): number {
  return steps.findIndex(({ start, end }, i) => {
    if (start === null) return false;
    const until = end ?? steps.slice(i + 1).find(s => s.start !== null)?.start ?? start + 60;
    return until < start ? time >= start || time < until : time >= start && time < until; // over midnight
  });
}

// Adds a routine, or replaces the one with this id.
export function saveRoutine(data: Data, input: { name: string; text: string }, id?: string): Data {
  const text = writeRoutine(readRoutine(input.text));
  if (!text) return data;
  const routine = { id: id ?? newId(), name: input.name.trim() || 'My routine', text };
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
