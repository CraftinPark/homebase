import {
  BOOK_STATUS, countRead, countReadThisYear, deleteBook, saveBook, shelves, stars, today, type Book, type BookStatus,
} from '@homebase/core';
import { useState } from 'react';
import { closeView } from '../navigation';
import { store, useData } from '../store';
import { Dialog } from './Dialog';
import { onSubmit } from './fields';

const COLORS = ['#d9694f', '#e8b04a', '#5a9fd4', '#7fb069', '#a77bca', '#e6dcc8'];
const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// Every book keeps its own color and size.
function bookStyle({ id }: Book) {
  const n = hash(id);
  return { background: COLORS[n % COLORS.length], height: 122 + (n >> 4) % 5 * 7, width: 36 + (n >> 8) % 3 * 5 };
}

function BookDialog({ book, onClose }: { book: Book | null; onClose: () => void }) {
  const [status, setStatus] = useState<BookStatus>(book?.status ?? 'read');
  return (
    <Dialog title={book ? book.title : 'Add a book'} onClose={onClose}>
      <form onSubmit={onSubmit(f => {
        store.update(data => saveBook(data, {
          title: String(f.get('title')),
          author: String(f.get('author')),
          status: f.get('status') as BookStatus,
          finished: String(f.get('finished')),
          rating: Number(f.get('rating')),
        }, book?.id));
        onClose();
      })}>
        <label className="wide">Title<input name="title" required defaultValue={book?.title} autoComplete="off" autoFocus={!book} /></label>
        <label className="wide">Author<input name="author" defaultValue={book?.author} autoComplete="off" /></label>
        <label>Status
          <select name="status" defaultValue={status} onChange={e => setStatus(e.target.value as BookStatus)}>
            {Object.entries(BOOK_STATUS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label hidden={status !== 'read'}>Finished
          <input name="finished" type="date" defaultValue={book?.status === 'read' ? book.finished : today()} />
        </label>
        <label hidden={status !== 'read'}>Rating
          <select name="rating" defaultValue={book?.rating ?? 0}>
            {[0, 1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n ? stars(n) : 'None'}</option>)}
          </select>
        </label>
        <div className="row wide">
          <button className="primary">{book ? 'Save' : 'Add book'}</button>
          {book && (
            <button type="button" onClick={() => {
              if (!confirm(`Delete "${book.title}"?`)) return;
              store.update(data => deleteBook(data, book.id));
              onClose();
            }}>Delete</button>
          )}
        </div>
      </form>
    </Dialog>
  );
}

export function ShelfView() {
  const { books } = useData();
  const [open, setOpen] = useState<Book | 'new' | null>(null);
  return (
    <Dialog title="Books" className="full wood" onClose={closeView}
      actions={<button type="button" className="primary" onClick={() => setOpen('new')}>Add book</button>}>
      <div className="page">
        <p className="muted">{countRead(books)} read, {countReadThisYear(books)} in {today().slice(0, 4)}</p>
        {books.length === 0 && <><div className="shelf" /><p>Your shelves are empty. Add the first book.</p></>}
        {shelves(books).map(shelf => (
          <section key={shelf.status}>
            <h2>{BOOK_STATUS[shelf.status]} ({shelf.books.length})</h2>
            <ul className="shelf">
              {shelf.books.map(book => (
                <li key={book.id}>
                  {/* Books you are reading face you; the others show their spine. */}
                  <button type="button" className={shelf.status === 'reading' ? 'book cover' : 'book'}
                    style={shelf.status === 'reading' ? { background: bookStyle(book).background } : bookStyle(book)}
                    title={[book.title, book.author, book.rating > 0 && stars(book.rating)].filter(Boolean).join('\n')}
                    onClick={() => setOpen(book)}>
                    <span>{book.title}</span>
                    {shelf.status === 'reading' && <small>{book.author}</small>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {open && <BookDialog book={open === 'new' ? null : open} onClose={() => setOpen(null)} />}
    </Dialog>
  );
}
