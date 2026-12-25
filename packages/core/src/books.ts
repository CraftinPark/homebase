import type { BookIconId } from './bookIcons';
import { newId, today, type Book, type BookStatus, type Chapter, type Data } from './data';

export const BOOK_STATUS: Record<BookStatus, string> = { reading: 'Reading', want: 'Want to read', read: 'Read' };
export const stars = (rating: number) => '★'.repeat(rating) + '☆'.repeat(5 - rating);

export type BookInput = Omit<Book, 'id' | 'chapters' | 'notes' | 'icon'>;

// Adds a book, or replaces the one with this id.
export function saveBook(data: Data, input: BookInput, id?: string): Data {
  const read = input.status === 'read';
  const old = data.books.find(b => b.id === id);
  const book: Book = {
    id: id ?? newId(),
    title: input.title.trim(),
    author: input.author.trim(),
    status: input.status,
    finished: read ? input.finished : '',
    rating: input.status === 'want' ? 0 : input.rating,
    chapters: old?.chapters ?? [],
    notes: old?.notes ?? '',
    icon: old?.icon,
  };
  if (!book.title) return data;
  return { ...data, books: id ? data.books.map(b => (b.id === id ? book : b)) : [...data.books, book] };
}

export const deleteBook = (data: Data, id: string): Data => ({ ...data, books: data.books.filter(b => b.id !== id) });

const changeBook = (data: Data, id: string, change: (book: Book) => Book): Data =>
  ({ ...data, books: data.books.map(b => (b.id === id ? change(b) : b)) });

export const rateBook = (data: Data, id: string, rating: number): Data => changeBook(data, id, b => ({ ...b, rating }));

export const noteBook = (data: Data, id: string, notes: string): Data => changeBook(data, id, b => ({ ...b, notes }));

// Without an icon, the title decides again.
export const pickIcon = (data: Data, id: string, icon?: BookIconId): Data => changeBook(data, id, b => ({ ...b, icon }));

export const finishBook = (data: Data, id: string, date = today()): Data =>
  changeBook(data, id, b => ({ ...b, status: 'read', finished: date }));

// Adds chapters at the end. Without a name, or when adding several, they are numbered.
export function addChapters(data: Data, id: string, name: string, count = 1): Data {
  return changeBook(data, id, b => {
    const added = Array.from({ length: Math.min(200, Math.max(1, Math.floor(count) || 1)) }, (_, i) => ({
      id: newId(),
      title: [name.trim() || 'Chapter', (!name.trim() || count > 1) && b.chapters.length + i + 1].filter(Boolean).join(' '),
      done: false,
      notes: '',
    }));
    return { ...b, chapters: [...b.chapters, ...added] };
  });
}

export const changeChapter = (data: Data, id: string, chapterId: string, change: Partial<Omit<Chapter, 'id'>>): Data =>
  changeBook(data, id, b => ({ ...b, chapters: b.chapters.map(c => (c.id === chapterId ? { ...c, ...change } : c)) }));

export const deleteChapter = (data: Data, id: string, chapterId: string): Data => changeBook(data, id, b =>
  ({ ...b, chapters: b.chapters.filter(c => c.id !== chapterId) }));

export function chapterProgress({ chapters }: Book) {
  const done = chapters.filter(c => c.done).length;
  return { done, total: chapters.length, percent: chapters.length ? done / chapters.length * 100 : 0 };
}

// Read, but not to the end. Without any chapter ticked off, nobody kept track, so it counts as read whole.
export function isPartlyRead(book: Book): boolean {
  const { done, total } = chapterProgress(book);
  return book.status === 'read' && done > 0 && done < total;
}

// All shelves, each with the latest finished first.
export function shelves(books: Book[]): { status: BookStatus; books: Book[] }[] {
  return (Object.keys(BOOK_STATUS) as BookStatus[])
    .map(status => ({
      status,
      books: books.filter(b => b.status === status).sort((a, b) => b.finished.localeCompare(a.finished)),
    }));
}

export const countRead = (books: Book[]) => books.filter(b => b.status === 'read').length;

export function countReadThisYear(books: Book[], date = today()) {
  return books.filter(b => b.status === 'read' && b.finished.startsWith(date.slice(0, 4))).length;
}
