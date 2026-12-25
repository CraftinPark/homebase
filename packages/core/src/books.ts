import { newId, today, type Book, type BookStatus, type Data } from './data';

export const BOOK_STATUS: Record<BookStatus, string> = { reading: 'Reading', want: 'Want to read', read: 'Read' };
export const stars = (rating: number) => '★'.repeat(rating) + '☆'.repeat(5 - rating);

export type BookInput = Omit<Book, 'id'>;

// Adds a book, or replaces the one with this id.
export function saveBook(data: Data, input: BookInput, id?: string): Data {
  const read = input.status === 'read';
  const book: Book = {
    id: id ?? newId(),
    title: input.title.trim(),
    author: input.author.trim(),
    status: input.status,
    finished: read ? input.finished : '',
    rating: read ? input.rating : 0,
  };
  if (!book.title) return data;
  return { ...data, books: id ? data.books.map(b => (b.id === id ? book : b)) : [...data.books, book] };
}

export const deleteBook = (data: Data, id: string): Data => ({ ...data, books: data.books.filter(b => b.id !== id) });

// The shelves that have books, each with the latest finished first.
export function shelves(books: Book[]): { status: BookStatus; books: Book[] }[] {
  return (Object.keys(BOOK_STATUS) as BookStatus[])
    .map(status => ({
      status,
      books: books.filter(b => b.status === status).sort((a, b) => b.finished.localeCompare(a.finished)),
    }))
    .filter(shelf => shelf.books.length > 0);
}

export const countRead = (books: Book[]) => books.filter(b => b.status === 'read').length;

export function countReadThisYear(books: Book[], date = today()) {
  return books.filter(b => b.status === 'read' && b.finished.startsWith(date.slice(0, 4))).length;
}
