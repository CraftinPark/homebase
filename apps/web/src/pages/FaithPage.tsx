import {
  BIBLE_ART, BIBLE_CHAPTERS, BIBLE_COLORS, CANDLE_ART, NEW_TESTAMENT, OLD_TESTAMENT, addPrayer, allChapters, answerPrayer, bibleBook, bibleProgress, chaptersRead, deletePrayer,
  nextChapter, readChapters, savePrayer,
  type BibleBook, type Prayer,
} from '@homebase/core';
import { useState, type CSSProperties } from 'react';
import { Pixels } from '../Pixels';
import { store, useData } from '../store';
import { Dialog } from './Dialog';
import { onSubmit } from './fields';

const chapterName = (book: BibleBook, chapter: number) => (book.id === 'psalms' ? `Psalm ${chapter}` : `${book.name} ${chapter}`);
const longDate = (day: string) => new Date(`${day}T12:00`).toLocaleDateString('en', { year: 'numeric', month: 'long', day: 'numeric' });

function Testament({ name, books, onOpen }: { name: string; books: BibleBook[]; onOpen: (id: string) => void }) {
  const data = useData();
  return (
    <section>
      <h2>{name}</h2>
      <ul className="scrolls">
        {books.map((book, i) => {
          const read = chaptersRead(data, book.id).length, { base, light, dark } = BIBLE_COLORS[book.group];
          const says = `${book.name}, ${read} of ${book.chapters} read`;
          return (
            <li key={book.id}>
              <button type="button" className={read === book.chapters ? 'tome whole' : 'tome'} title={says} aria-label={says} onClick={() => onOpen(book.id)}
                style={{ '--base': base, '--light': light, '--dark': dark, '--read': read / book.chapters, height: 140 + i * 7 % 5 * 4 } as CSSProperties}>
                <span>{book.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function BookOfBible({ book, onClose }: { book: BibleBook; onClose: () => void }) {
  const read = chaptersRead(useData(), book.id), isWhole = read.length === book.chapters;
  const mark = (chapters: number[], on: boolean) => store.update(d => readChapters(d, book.id, chapters, on));
  return (
    <Dialog title={book.name} className="tome-dialog" onClose={onClose}>
      <p className="muted" role="status">{isWhole ? 'You have read all of it.' : `${read.length} of ${book.chapters} read. Tap a chapter once you have read it.`}</p>
      <ol className="chapter-grid">
        {allChapters(book).map(n => {
          const on = read.includes(n);
          return <li key={n}><button type="button" aria-pressed={on} aria-label={`Chapter ${n}`} onClick={() => mark([n], !on)}>{n}</button></li>;
        })}
      </ol>
      <button type="button" onClick={() => {
        if (!isWhole) mark(allChapters(book), true);
        else if (confirm(`Mark all of ${book.name} as not read?`)) mark(allChapters(book), false);
      }}>{isWhole ? 'Start it over' : 'I have read the whole book'}</button>
    </Dialog>
  );
}

function PrayerDialog({ prayer, onClose }: { prayer: Prayer; onClose: () => void }) {
  return (
    <Dialog title="Prayer" onClose={onClose}>
      <form onSubmit={onSubmit(f => {
        store.update(d => savePrayer(d, prayer.id, { text: String(f.get('text')), notes: String(f.get('notes')) }));
        onClose();
      })}>
        <label className="wide">Praying for<input name="text" required autoComplete="off" defaultValue={prayer.text} /></label>
        <label className="wide">Notes<textarea name="notes" rows={5} defaultValue={prayer.notes} placeholder={prayer.answered ? 'How was it answered?' : 'Anything you want to remember'} /></label>
        <button className="primary">Save</button>
        <button type="button" onClick={() => {
          store.update(d => answerPrayer(d, prayer.id, !prayer.answered));
          if (prayer.answered) onClose(); // or else it stays open, to write down how
        }}>{prayer.answered ? 'Still praying' : 'Answered'}</button>
        <button type="button" onClick={() => {
          if (!confirm('Delete this prayer?')) return;
          store.update(d => deletePrayer(d, prayer.id));
          onClose();
        }}>Delete</button>
      </form>
    </Dialog>
  );
}

function PrayerList({ prayers, onOpen }: { prayers: Prayer[]; onOpen: (id: string) => void }) {
  return (
    <ul className="prayer-list">
      {prayers.map(p => (
        <li key={p.id}>
          <button type="button" onClick={() => onOpen(p.id)}>
            <b>{p.text}</b>{p.notes && <span>{p.notes}</span>}{p.answered && <small>{longDate(p.answered)}</small>}
          </button>
        </li>
      ))}
    </ul>
  );
}

// Just a place to keep them. There are no counts or streaks on purpose.
function Prayers() {
  const { prayers } = useData();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = prayers.find(p => p.id === openId), answered = prayers.filter(p => p.answered).reverse();
  return (
    <section className="prayers">
      <header>
        <Pixels art={CANDLE_ART} size={4} className="candle" />
        <h2>Prayer</h2>
      </header>
      <PrayerList prayers={prayers.filter(p => !p.answered)} onOpen={setOpenId} />
      <form onSubmit={e => {
        const form = e.currentTarget;
        onSubmit(f => { store.update(d => addPrayer(d, String(f.get('prayer')))); form.reset(); })(e);
      }}>
        <input name="prayer" required autoComplete="off" aria-label="Who or what is on your heart?" placeholder="Who or what is on your heart?" />
        <button aria-label="Add a prayer">+</button>
      </form>
      {answered.length > 0 && <details><summary>Answered</summary><PrayerList prayers={answered} onOpen={setOpenId} /></details>}
      {open && <PrayerDialog prayer={open} onClose={() => setOpenId(null)} />}
    </section>
  );
}

export function FaithPage() {
  const data = useData(), progress = bibleProgress(data), next = nextChapter(data);
  const [openId, setOpenId] = useState<string | null>(null);
  const open = openId ? bibleBook(openId) : undefined;
  return (
    <div className="page">
      <header className="faith-title">
        <Pixels art={BIBLE_ART} size={5} />
        <div>
          <h1>FAITH</h1>
          <p>{progress.chapters} of {BIBLE_CHAPTERS.toLocaleString('en')} chapters · {progress.books} of 66 books</p>
        </div>
      </header>
      <div className="next-chapter">
        {next ? (
          <>
            <p>Next<b>{chapterName(next.book, next.chapter)}</b></p>
            <button type="button" className="primary" onClick={() => store.update(d => readChapters(d, next.book.id, [next.chapter]))}>I read it</button>
          </>
        ) : <p>{progress.books === 66 ? 'You have read the whole Bible.' : 'Tap the book you are reading to begin.'}</p>}
      </div>
      <div className="lectern">
        <Testament name="Old Testament" books={OLD_TESTAMENT} onOpen={setOpenId} />
        <Testament name="New Testament" books={NEW_TESTAMENT} onOpen={setOpenId} />
      </div>
      <Prayers />
      {open && <BookOfBible book={open} onClose={() => setOpenId(null)} />}
    </div>
  );
}
