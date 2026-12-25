import {
  BOOK_STATUS, STAR, addChapters, chapterProgress, deleteBook, deleteChapter, finishBook, rateBook, saveBook, today,
  toggleChapter, type Book, type BookStatus,
} from '@homebase/core';
import { useState } from 'react';
import { Pixels } from '../Pixels';
import { store } from '../store';
import { BookCover } from './BookCover';
import { Dialog } from './Dialog';
import { onSubmit } from './fields';

function BookForm({ book, status: initial, onDone }: { book?: Book; status: BookStatus; onDone: () => void }) {
  const [status, setStatus] = useState(initial);
  return (
    <form onSubmit={onSubmit(f => {
      store.update(data => saveBook(data, {
        title: String(f.get('title')),
        author: String(f.get('author')),
        status,
        finished: String(f.get('finished')),
        rating: book?.rating ?? 0,
      }, book?.id));
      onDone();
    })}>
      <label className="wide">Title<input name="title" required defaultValue={book?.title} autoComplete="off" autoFocus={!book} /></label>
      <label className="wide">Author<input name="author" defaultValue={book?.author} autoComplete="off" /></label>
      <label>Shelf
        <select name="status" value={status} onChange={e => setStatus(e.target.value as BookStatus)}>
          {Object.entries(BOOK_STATUS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label hidden={status !== 'read'}>Finished
        <input name="finished" type="date" defaultValue={book?.status === 'read' ? book.finished : today()} />
      </label>
      <button className="primary">{book ? 'Save' : 'Put it on the shelf'}</button>
    </form>
  );
}

function Rating({ book }: { book: Book }) {
  return (
    <div className="rating" role="group" aria-label="Rating">
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} type="button" className={n <= book.rating ? 'on' : ''} aria-pressed={n === book.rating}
          aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
          // The same star again takes the rating away.
          onClick={() => store.update(d => rateBook(d, book.id, n === book.rating ? 0 : n))}>
          <Pixels art={STAR} size={3} />
        </button>
      ))}
    </div>
  );
}

function Chapters({ book }: { book: Book }) {
  const { done, total, percent } = chapterProgress(book);
  return (
    <section className="chapters">
      <h2>Chapters {total > 0 && <small>{done} of {total}</small>}</h2>
      {total > 0 && <div className="bar"><div style={{ width: `${percent}%` }} /></div>}
      <ul>
        {book.chapters.map(c => (
          <li key={c.id} className="row">
            <label className="grow">
              <input type="checkbox" checked={c.done} onChange={() => store.update(d => toggleChapter(d, book.id, c.id))} />
              <span>{c.title}</span>
            </label>
            <button type="button" aria-label={`Delete ${c.title}`}
              onClick={() => store.update(d => deleteChapter(d, book.id, c.id))}>✕</button>
          </li>
        ))}
      </ul>
      {total > 0 && done === total && book.status !== 'read' && (
        <button type="button" className="primary finish" onClick={() => store.update(d => finishBook(d, book.id))}>
          All chapters done! Move it to Read
        </button>
      )}
      <form key={total} onSubmit={onSubmit(f =>
        store.update(d => addChapters(d, book.id, String(f.get('name')), Number(f.get('count')))))}>
        <label className="name">Name (optional)<input name="name" placeholder={`Chapter ${total + 1}`} autoComplete="off" /></label>
        <label className="count">How many<input name="count" type="number" min="1" max="200" defaultValue={1} /></label>
        <button>Add</button>
      </form>
    </section>
  );
}

export function NewBookDialog({ status, onClose }: { status: BookStatus; onClose: () => void }) {
  return <Dialog title="A new book" onClose={onClose}><BookForm status={status} onDone={onClose} /></Dialog>;
}

export function BookDialog({ book, onClose }: { book: Book; onClose: () => void }) {
  return (
    <Dialog title={book.title} className="open-book" onClose={onClose}>
      <div className="about">
        <BookCover book={book} />
        <div>
          {book.author && <p>by {book.author}</p>}
          <p className="muted">{BOOK_STATUS[book.status]}{book.finished && ` · finished ${book.finished}`}</p>
          {book.status === 'want' ? <p className="muted">You can rate it once you start reading.</p> : <Rating book={book} />}
        </div>
      </div>
      <Chapters book={book} />
      <details>
        <summary>Edit or delete</summary>
        <BookForm key={book.status} book={book} status={book.status} onDone={onClose} />
        <button type="button" className="delete" onClick={() => {
          if (!confirm(`Delete "${book.title}"?`)) return;
          store.update(data => deleteBook(data, book.id));
          onClose();
        }}>Delete book</button>
      </details>
    </Dialog>
  );
}
