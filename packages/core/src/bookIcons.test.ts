import { describe, expect, it } from 'vitest';
import { ANY_ICONS, BOOK_ICONS, BOOK_ICON_IDS, bookLook, emptyData, iconForTitle, pickIcon, saveBook, upgrade } from './index';

const input = { title: 'Prayer', author: '', status: 'reading' as const, finished: '', rating: 0 };

describe('book icons', () => {
  it('are 9x9', () => {
    for (const id of BOOK_ICON_IDS) {
      const { rows } = BOOK_ICONS[id];
      expect(rows.map(r => r.length), id).toEqual(Array(9).fill(9));
      expect(rows.join(''), id).toMatch(/^[.x]+$/);
    }
    expect(new Set(BOOK_ICON_IDS.map(id => BOOK_ICONS[id].rows.join())).size).toBe(BOOK_ICON_IDS.length);
  });
  it('fit the title', () => {
    const titles = {
      Prayer: 'candle', prayer: 'candle', 기도: 'candle', '기도의 힘': 'candle', 'The Psychology of Money': 'bulb', 'Rich Dad Poor Dad': 'coin',
      'The Art of War': 'sword', 'Atomic Habits': 'clock', "God's Smuggler": 'cross', '달과 6펜스': 'moon', '어린 왕자': 'crown',
      'The Old Man and the Sea': 'wave', '산의 노래': 'mountains', 'Clean Code': 'code', 'A Game of Thrones': 'crown',
    };
    for (const [title, id] of Object.entries(titles)) expect(iconForTitle(title), title).toBe(id);
    expect(iconForTitle('기도'.normalize('NFD'))).toBe('candle');
  });
  it('are not taken from a part of another word', () => {
    for (const title of ['Dune', 'Warm Start', 'The Catcher in the Rye', 'Seasons', '산업', '경기도', '잘 쓰는 법', '새 출발', 'The Girl on the Train', '']) expect(iconForTitle(title), title).toBeUndefined();
  });
  it('are random but stay the same when the title says nothing', () => {
    const look = (id: string) => bookLook({ ...input, id, title: 'Dune', chapters: [], notes: '' }).emblem.rows.join();
    expect(look('a')).toBe(look('a'));
    expect(new Set(Array.from({ length: 300 }, (_, i) => look(`book${i}`))).size).toBe(ANY_ICONS.length);
  });
  it('can be picked, are kept when the book is edited, and can be automatic again', () => {
    let d = saveBook(emptyData(), input);
    const { id } = d.books[0];
    const rows = () => bookLook(d.books[0]).emblem.rows;
    expect(rows()).toBe(BOOK_ICONS.candle.rows);
    d = upgrade(JSON.parse(JSON.stringify(saveBook(pickIcon(d, id, 'crown'), { ...input, title: 'Prayers' }, id))));
    expect(rows()).toBe(BOOK_ICONS.crown.rows);
    d = pickIcon(d, id);
    expect(rows()).toBe(BOOK_ICONS.candle.rows);
    d = upgrade({ books: [{ ...d.books[0], icon: 'gone' as 'crown' }] });
    expect(rows()).toBe(BOOK_ICONS.candle.rows);
  });
});
