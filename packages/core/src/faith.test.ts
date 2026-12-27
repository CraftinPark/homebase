import { describe, expect, it } from 'vitest';
import {
  BIBLE, BIBLE_CHAPTERS, NEW_TESTAMENT, OLD_TESTAMENT, addPrayer, allChapters, answerPrayer, bibleBook, bibleProgress, chaptersRead, deletePrayer, emptyData, nextChapter, readChapters, roomBible,
  savePrayer, upgrade,
} from './index';

describe('faith', () => {
  it('has all 66 books with 1,189 chapters', () => {
    expect([OLD_TESTAMENT.length, NEW_TESTAMENT.length, new Set(BIBLE.map(b => b.id)).size]).toEqual([39, 27, 66]);
    expect(OLD_TESTAMENT.reduce((n, b) => n + b.chapters, 0)).toBe(929);
    expect(BIBLE_CHAPTERS).toBe(1189);
  });
  it('marks chapters as read, each once, and takes that back', () => {
    let d = readChapters(readChapters(emptyData(), 'ruth', [2, 1]), 'ruth', [2, 9]);
    expect(chaptersRead(d, 'ruth')).toEqual([1, 2]);
    d = readChapters(d, 'ruth', [3, 4]);
    expect(bibleProgress(d)).toEqual({ chapters: 4, books: 1 });
    expect(readChapters(d, 'ruth', [1, 2, 3, 4], false).bible).toEqual([]);
    expect(upgrade(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(upgrade({ bible: 'x', prayers: [{ id: 1 }] } as never)).toMatchObject({ bible: [], prayers: [] });
  });
  it('goes on in the book read last, then in the next one', () => {
    const at = (d = emptyData()) => { const n = nextChapter(d); return n && `${n.book.name} ${n.chapter}`; };
    expect(at()).toBe(null);
    let d = readChapters(emptyData(), 'mark', [1, 2], true, 1000);
    d = readChapters(d, 'ruth', [1, 2, 3], true, 2000);
    expect(at(d)).toBe('Ruth 4');
    expect(at(readChapters(d, 'mark', [2], false, 3000))).toBe('Ruth 4'); // a correction isn't reading
    d = readChapters(d, 'ruth', [4], true, 4000);
    expect(at(d)).toBe('1 Samuel 1');
    expect(at(readChapters(d, 'revelation', allChapters(bibleBook('revelation')!), true, 5000))).toBe('Genesis 1');
    expect(at(BIBLE.reduce((all, b) => readChapters(all, b.id, allChapters(b)), d))).toBe(null);
  });
  it('keeps prayers without earning anything, and lights the candle for open ones', () => {
    let d = addPrayer(addPrayer(emptyData(), ' Mum '), '  ');
    expect(d.prayers).toMatchObject([{ text: 'Mum', answered: '' }]);
    expect(roomBible(d).candle).toBe(true);
    const { id } = d.prayers[0];
    d = answerPrayer(savePrayer(d, id, { text: '', notes: 'surgery' }), id, true, '2026-12-26');
    expect(d.prayers).toMatchObject([{ text: 'Mum', notes: 'surgery', answered: '2026-12-26' }]);
    expect(roomBible(d).candle).toBe(false);
    expect([d.coins, d.earned]).toEqual([emptyData().coins, []]);
    expect(deletePrayer(d, id).prayers).toEqual([]);
  });
});
