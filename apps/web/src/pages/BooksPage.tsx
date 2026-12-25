import {
  BOOK_STATUS, countRead, countReadThisYear, deleteBook, saveBook, shelves, stars, today,
  type Book, type BookStatus,
} from '@homebase/core';
import { useState, type FormEvent } from 'react';
import { Backup } from '../Backup';
import { store, useData } from '../store';

function BookForm({ book, onDone }: { book: Book | null; onDone: () => void }) {
  const [status, setStatus] = useState<BookStatus>(book?.status ?? 'read');

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    store.update(data => saveBook(data, {
      title: String(f.get('title')),
      author: String(f.get('author')),
      status: f.get('status') as BookStatus,
      finished: String(f.get('finished')),
      rating: Number(f.get('rating')),
    }, book?.id));
    onDone();
  }

  return (
    <form onSubmit={submit}>
      <label>Title<input name="title" required defaultValue={book?.title} autoComplete="off" /></label>
      <label>Author<input name="author" defaultValue={book?.author} autoComplete="off" /></label>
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
      <button className="primary">{book ? 'Save' : 'Add book'}</button>
      {book && <button type="button" onClick={onDone}>Cancel</button>}
    </form>
  );
}

function BookCard({ book, onEdit }: { book: Book; onEdit: () => void }) {
  return (
    <li className="row">
      <div className="grow">
        <div>{book.title}</div>
        <div className="muted">{[book.author, book.finished].filter(Boolean).join(' · ')}</div>
        {book.rating > 0 && (
          <div className="stars" role="img" aria-label={`${book.rating} of 5 stars`}>{stars(book.rating)}</div>
        )}
      </div>
      <button aria-label={`Edit ${book.title}`} onClick={onEdit}>Edit</button>
      <button aria-label={`Delete ${book.title}`} onClick={() => {
        if (confirm(`Delete "${book.title}"?`)) store.update(data => deleteBook(data, book.id));
      }}>✕</button>
    </li>
  );
}

export function BooksPage() {
  const { books } = useData();
  const [editId, setEditId] = useState<string | null>(null);
  const [formCount, setFormCount] = useState(0); // a new key gives an empty form
  const editing = books.find(b => b.id === editId) ?? null;

  return (
    <div className="page">
      <h1>Books</h1>
      <p className="muted">{countRead(books)} read, {countReadThisYear(books)} in {today().slice(0, 4)}</p>
      <BookForm key={editing?.id ?? formCount} book={editing} onDone={() => {
        setEditId(null);
        setFormCount(n => n + 1);
      }} />
      {shelves(books).map(shelf => (
        <section key={shelf.status}>
          <h2>{BOOK_STATUS[shelf.status]} ({shelf.books.length})</h2>
          <ul className="cards">
            {shelf.books.map(book => (
              <BookCard key={book.id} book={book} onEdit={() => {
                setEditId(book.id);
                document.querySelector('main')?.scrollTo(0, 0);
              }} />
            ))}
          </ul>
        </section>
      ))}
      <Backup />
    </div>
  );
}
