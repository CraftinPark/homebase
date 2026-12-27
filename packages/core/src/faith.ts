import { newId, today, type Data } from './data';
import type { Art } from './library';

// The books of the Bible with their chapters, in order, and the prayers. Reading is kept for each chapter. Prayer isn't
// measured on purpose: no counts, no streaks and no rewards.
export type BibleGroup = 'law' | 'history' | 'wisdom' | 'prophets' | 'gospels' | 'letters' | 'revelation';
export interface BibleBook { id: string; name: string; chapters: number; group: BibleGroup }

const books = (group: BibleGroup, list: string): BibleBook[] => list.split(', ').map(entry => {
  const [, name, chapters] = entry.match(/^(.+) (\d+)$/)!;
  return { id: name.toLowerCase().replaceAll(' ', '-'), name, chapters: Number(chapters), group };
});
export const OLD_TESTAMENT: BibleBook[] = [
  ...books('law', 'Genesis 50, Exodus 40, Leviticus 27, Numbers 36, Deuteronomy 34'),
  ...books('history', 'Joshua 24, Judges 21, Ruth 4, 1 Samuel 31, 2 Samuel 24, 1 Kings 22, 2 Kings 25, 1 Chronicles 29, 2 Chronicles 36, Ezra 10, Nehemiah 13, Esther 10'),
  ...books('wisdom', 'Job 42, Psalms 150, Proverbs 31, Ecclesiastes 12, Song of Songs 8'),
  ...books('prophets', 'Isaiah 66, Jeremiah 52, Lamentations 5, Ezekiel 48, Daniel 12, Hosea 14, Joel 3, Amos 9, Obadiah 1, Jonah 4, Micah 7, Nahum 3, Habakkuk 3, Zephaniah 3, Haggai 2, Zechariah 14, Malachi 4'),
];
export const NEW_TESTAMENT: BibleBook[] = [
  ...books('gospels', 'Matthew 28, Mark 16, Luke 24, John 21'),
  ...books('history', 'Acts 28'),
  ...books('letters', 'Romans 16, 1 Corinthians 16, 2 Corinthians 13, Galatians 6, Ephesians 6, Philippians 4, Colossians 4, 1 Thessalonians 5, 2 Thessalonians 3, 1 Timothy 6, 2 Timothy 4, Titus 3, Philemon 1, Hebrews 13, James 5, 1 Peter 5, 2 Peter 3, 1 John 5, 2 John 1, 3 John 1, Jude 1'),
  ...books('revelation', 'Revelation 22'),
];
export const BIBLE = [...OLD_TESTAMENT, ...NEW_TESTAMENT];
export const BIBLE_CHAPTERS = BIBLE.reduce((sum, b) => sum + b.chapters, 0);
export const bibleBook = (id: string) => BIBLE.find(b => b.id === id);

export const BIBLE_COLORS: Record<BibleGroup, { base: string; light: string; dark: string }> = {
  law: { base: '#b8483f', light: '#d9695a', dark: '#87302f' },
  history: { base: '#d08a3a', light: '#eeb060', dark: '#9a6023' },
  wisdom: { base: '#5d8f4c', light: '#80b46c', dark: '#406835' },
  prophets: { base: '#3f7fb5', light: '#62a4d8', dark: '#295a86' },
  gospels: { base: '#c33d4b', light: '#e4646c', dark: '#8c2937' },
  letters: { base: '#2f8a83', light: '#55b3a9', dark: '#1f615d' },
  revelation: { base: '#7f58a8', light: '#a27ccc', dark: '#5b3c7e' },
};

export interface BibleReading { id: string; chapters: number[]; at: number } // the chapters read, and when the last one was, in ms
export interface Prayer { id: string; text: string; notes: string; answered: string } // YYYY-MM-DD, or empty

export function cleanBible(readings: unknown): BibleReading[] {
  if (!Array.isArray(readings)) return [];
  return readings.filter(r => typeof r?.id === 'string' && Array.isArray(r.chapters)).map(({ id, chapters, at }) => {
    const most = bibleBook(id)?.chapters ?? Infinity;
    const read = [...new Set(chapters as unknown[])].filter((n): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) <= most);
    return { id, chapters: read.sort((a, b) => a - b), at: Number.isFinite(at) ? at : 0 };
  });
}
export const cleanPrayers = (prayers: unknown): Prayer[] => (Array.isArray(prayers)
  ? prayers.filter(p => typeof p?.id === 'string' && typeof p.text === 'string').map(({ id, text, notes, answered }) => ({ id, text, notes: notes ?? '', answered: answered ?? '' })) : []);

export const chaptersRead = (data: Data, id: string): number[] => data.bible.find(r => r.id === id)?.chapters ?? [];

function setChapters(data: Data, id: string, chapters: number[], at: number): Data {
  const others = data.bible.filter(r => r.id !== id);
  return { ...data, bible: chapters.length ? [...others, ...cleanBible([{ id, chapters, at }])] : others };
}
// Marks chapters as read, or as not read. Only reading changes where to go on.
export function readChapters(data: Data, id: string, chapters: number[], read = true, now = Date.now()): Data {
  const before = chaptersRead(data, id), at = data.bible.find(r => r.id === id)?.at ?? 0;
  return setChapters(data, id, read ? [...before, ...chapters] : before.filter(n => !chapters.includes(n)), read ? now : at);
}
export const allChapters = (book: BibleBook) => Array.from({ length: book.chapters }, (_, i) => i + 1);

export function bibleProgress(data: Data) {
  const read = BIBLE.map(b => chaptersRead(data, b.id).length);
  return { chapters: read.reduce((a, b) => a + b, 0), books: BIBLE.filter((b, i) => read[i] === b.chapters).length };
}

// Where to go on: after the chapters read in the book read last, or else in the next book that isn't finished.
export function nextChapter(data: Data): { book: BibleBook; chapter: number } | null {
  const last = data.bible.reduce<BibleReading | null>((best, r) => (bibleBook(r.id) && (!best || r.at > best.at) ? r : best), null);
  if (!last) return null;
  const start = BIBLE.findIndex(b => b.id === last.id);
  for (let i = 0; i < BIBLE.length; i++) {
    const book = BIBLE[(start + i) % BIBLE.length], read = chaptersRead(data, book.id);
    const chapter = allChapters(book).find(n => !read.includes(n));
    if (chapter) return { book, chapter };
  }
  return null;
}

export function addPrayer(data: Data, text: string): Data {
  return text.trim() ? { ...data, prayers: [...data.prayers, { id: newId(), text: text.trim(), notes: '', answered: '' }] } : data;
}
export const savePrayer = (data: Data, id: string, input: { text: string; notes: string }): Data => ({
  ...data, prayers: data.prayers.map(p => (p.id === id ? { ...p, text: input.text.trim() || p.text, notes: input.notes.trim() } : p)),
});
export const answerPrayer = (data: Data, id: string, answered: boolean, day = today()): Data =>
  ({ ...data, prayers: data.prayers.map(p => (p.id === id ? { ...p, answered: answered ? day : '' } : p)) });
export const deletePrayer = (data: Data, id: string): Data => ({ ...data, prayers: data.prayers.filter(p => p.id !== id) });

// What shows in the room: how much of each book is read, from 0 to 1, and whether the candle burns, which it does while
// there is something to pray for.
export interface RoomBible { read: number[]; candle: boolean }
export const roomBible = (data: Pick<Data, 'bible' | 'prayers'>): RoomBible => ({
  read: BIBLE.map(b => (data.bible.find(r => r.id === b.id)?.chapters.length ?? 0) / b.chapters),
  candle: data.prayers.some(p => !p.answered),
});

// A Bible with a cross and a ribbon, and a candle, for the page.
export const BIBLE_ART: Art = {
  rows: [
    '..oooooooooooo..', '.oBbbbbbbbbbbbo.', '.oBbbbbyybbbbbo.', '.oBbbbbyybbbbbo.', '.oBbbyyyyyybbbo.', '.oBbbyyyyyybbbo.', '.oBbbbbyybbbbbo.',
    '.oBbbbbyybbbbbo.', '.oBbbbbyybbbbbo.', '.oBbbbbyybbbbbo.', '.oBbbbbbbbbbbbo.', '.oBoooooooooooo.', '.oBwwwwwwwwwwwo.', '.oBWWWWWWWWWWWo.', '..ooooooorroooo.', '.........rr.....',
  ],
  colors: { o: '#1a1220', b: '#8c2f3b', B: '#b54850', y: '#ffd06a', w: '#fff3d6', W: '#d9c49a', r: '#e4646c' },
};
export const CANDLE_ART: Art[] = ['...y...|..yYy..|..yYy..|...Y...', '..y....|..yy...|..yYy..|...Y...'].map(flame => ({
  rows: [...flame.split('|'), '...o...', '..wwW..', '..wwW..', '..wwW..', '..wwW..', 'gggggGG', '.gggGG.'],
  colors: { y: '#ff9d3c', Y: '#fff0a8', o: '#3a2418', w: '#f6ead0', W: '#d3c09a', g: '#d9a441', G: '#9a6c22' },
}));
