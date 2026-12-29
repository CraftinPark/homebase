import {
  BOOK_ICONS, BOOK_ICON_IDS, BOOK_STATUS, NOTE, STAR, addChapters, changeChapter, chapterProgress, deleteBook, deleteChapter, finishBook, isPartlyRead, noteBook, pickIcon,
  rateBook, saveBook, today, type Book, type BookStatus, type Chapter,
} from '@homebase/core';
import { useState } from 'react';
import { Pixels } from '../Pixels';
import { updateAndEarn } from '../rewards';
import { store } from '../store';
import { BookCover } from './BookCover';
import { Dialog } from './Dialog';
import { onSubmit } from './fields';

function BookForm({ book, status: initial, onDone }: { book?: Book; status: BookStatus; onDone: () => void }) {
  const [status, setStatus] = useState(initial);
  return (
    <form onSubmit={onSubmit((f, button) => {
      updateAndEarn(data => saveBook(data, {
        title: String(f.get('title')),
        author: String(f.get('author')),
        status,
        finished: String(f.get('finished')),
        rating: book?.rating ?? 0,
      }, book?.id), button);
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

function IconPicker({ book }: { book: Book }) {
  const pick = (icon?: Book['icon']) => store.update(d => pickIcon(d, book.id, icon));
  return (
    <details>
      <summary>Change icon</summary>
      <div className="icons" role="group" aria-label="Icon">
        <button type="button" aria-pressed={!book.icon} onClick={() => pick()}>Automatic</button>
        {BOOK_ICON_IDS.map(id => (
          <button key={id} type="button" aria-pressed={id === book.icon} aria-label={BOOK_ICONS[id].name} title={BOOK_ICONS[id].name}
            onClick={() => pick(id)}>
            <Pixels art={{ rows: BOOK_ICONS[id].rows, colors: { x: 'currentColor' } }} size={3} />
          </button>
        ))}
      </div>
    </details>
  );
}

// Saves with every key, so there is nothing to lose.
function Notes({ label, placeholder, value, onChange }: {
  label: string; placeholder: string; value: string; onChange: (notes: string) => void;
}) {
  return (
    <label className="notes">{label}
      <textarea value={value} placeholder={placeholder} rows={5} onChange={e => onChange(e.target.value)} />
    </label>
  );
}

const scrollIntoView = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

function OpenChapter({ book, chapter, onClose }: { book: Book; chapter: Chapter; onClose: () => void }) {
  const change = (changes: Partial<Chapter>) => store.update(d => changeChapter(d, book.id, chapter.id, changes));
  return (
    <li className="open-chapter" ref={scrollIntoView}>
      <div className="row">
        <input className="grow" aria-label="Chapter name" value={chapter.title} autoComplete="off"
          onChange={e => change({ title: e.target.value })} />
        <button type="button" className={chapter.done ? '' : 'primary'} onClick={e => updateAndEarn(d => changeChapter(d, book.id, chapter.id, { done: !chapter.done }), e.currentTarget)}>
          {chapter.done ? 'Not done yet' : 'Mark as done'}
        </button>
      </div>
      <Notes label="Chapter notes" placeholder="What happened? What do you want to remember?"
        value={chapter.notes} onChange={notes => change({ notes })} />
      <div className="row">
        <button type="button" onClick={onClose}>Close chapter</button>
        <button type="button" onClick={() => {
          if (chapter.notes && !confirm(`Delete "${chapter.title}" and its notes?`)) return;
          onClose();
          store.update(d => deleteChapter(d, book.id, chapter.id));
        }}>Delete chapter</button>
      </div>
    </li>
  );
}

function Chapters({ book }: { book: Book }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { done, total, percent } = chapterProgress(book);
  const open = book.chapters.find(c => c.id === openId);

  function add() {
    store.update(d => addChapters(d, book.id, ''));
    setOpenId(store.get().books.find(b => b.id === book.id)?.chapters.at(-1)?.id ?? null);
  }

  return (
    <section className="chapters">
      <h2>Chapters {total > 0 && <small>{done} of {total}</small>}</h2>
      {total > 0 && <div className="bar"><div style={{ width: `${percent}%` }} /></div>}
      <ul className="tiles">
        {book.chapters.map((c, i) => [
          <li key={c.id}>
            <button type="button" className={c.done ? 'tile done' : 'tile'} aria-expanded={c === open}
              onClick={() => setOpenId(c === open ? null : c.id)}>
              <b>{i + 1}</b>
              <span>{c.title || 'Untitled'}</span>
              {c.notes && <Pixels art={NOTE} size={2} className="has-notes" label="Has notes" />}
            </button>
            <input type="checkbox" checked={c.done} aria-label={`${c.title} is done`}
              onChange={e => updateAndEarn(d => changeChapter(d, book.id, c.id, { done: !c.done }), e.currentTarget)} />
          </li>,
          // It takes a whole row, and the next tiles fill up the row before it.
          c === open && <OpenChapter key={`${c.id} open`} book={book} chapter={c} onClose={() => setOpenId(null)} />,
        ])}
        <li><button type="button" className="tile new" onClick={add}><b>+</b><span>Add chapter</span></button></li>
      </ul>
      {(book.status === 'reading' || (book.status === 'want' && total > 0 && done === total)) && (
        <button type="button" className={total > 0 && done === total ? 'primary finish' : 'finish'}
          onClick={e => updateAndEarn(d => finishBook(d, book.id), e.currentTarget)}>
          {total > 0 && done === total ? 'All chapters done! Move it to Read'
            : done > 0 ? `Stop at ${done} of ${total} chapters and move it to Read` : 'Move it to Read'}
        </button>
      )}
      <details>
        <summary>Add several chapters at once</summary>
        <form key={total} onSubmit={onSubmit(f => store.update(d => addChapters(d, book.id, '', Number(f.get('count')))))}>
          <label className="count">How many<input name="count" type="number" min="1" max="200" required defaultValue={10} /></label>
          <button>Add</button>
        </form>
      </details>
    </section>
  );
}

export function NewBookDialog({ status, onClose }: { status: BookStatus; onClose: () => void }) {
  return <Dialog title="A new book" onClose={onClose}><BookForm status={status} onDone={onClose} /></Dialog>;
}

export function BookDialog({ book, onClose }: { book: Book; onClose: () => void }) {
  const { done, total } = chapterProgress(book);
  return (
    <Dialog title={book.title} className="open-book" onClose={onClose}>
      <div className="about">
        <BookCover book={book} />
        <div>
          {book.author && <p>by {book.author}</p>}
          <p className="muted">{isPartlyRead(book) ? `Read ${done} of ${total} chapters` : BOOK_STATUS[book.status]}
            {book.finished && ` · ${isPartlyRead(book) ? 'stopped' : 'finished'} ${book.finished}`}</p>
          {book.status === 'want' ? <p className="muted">You can rate it once you start reading.</p> : <Rating book={book} />}
        </div>
      </div>
      <IconPicker book={book} />
      <Notes label="Book notes" placeholder="Thoughts, quotes, why you picked it up..."
        value={book.notes} onChange={notes => store.update(d => noteBook(d, book.id, notes))} />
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
