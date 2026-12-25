import {
  BOOK_STATUS, SHELF_DECOR, TURNING_BOOK, chapterProgress, countRead, countReadThisYear, shelves, stars, today,
  type Book, type BookStatus,
} from '@homebase/core';
import { useState, type CSSProperties } from 'react';
import { Pixels } from '../Pixels';
import { useData } from '../store';
import { BookCover, BookSpine } from './BookCover';
import { BookDialog, NewBookDialog } from './BookDialog';

const DECOR: Record<BookStatus, keyof typeof SHELF_DECOR> = { reading: 'candle', want: 'plant', read: 'cat' };

function describe(book: Book) {
  const { done, total } = chapterProgress(book);
  return [book.title, book.author, book.rating > 0 && stars(book.rating), total > 0 && `${done} of ${total} chapters`]
    .filter(Boolean).join('\n');
}

function Title() {
  const { books } = useData();
  return (
    <header className="library-title">
      <div className="icon">
        <Pixels art={TURNING_BOOK} size={5} />
        {[0, 1, 2, 3, 4].map(i => <i key={i} style={{ '--i': i } as CSSProperties} />)}
      </div>
      <div>
        <h1 aria-label="Books">
          {[...'BOOKS'].map((letter, i) => <span key={i} aria-hidden style={{ '--i': i } as CSSProperties}>{letter}</span>)}
        </h1>
        <p>{countRead(books)} read · {countReadThisYear(books)} in {today().slice(0, 4)}</p>
      </div>
    </header>
  );
}

export function BooksPage() {
  const { books } = useData();
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState<BookStatus | null>(null);
  const open = books.find(b => b.id === openId);

  return (
    <div className="page">
      <Title />
      <div className="bookcase">
        {shelves(books).map(({ status, books: shelved }) => (
          <section key={status}>
            <h2>{BOOK_STATUS[status]}<small>{shelved.length}</small></h2>
            <ul className="shelf">
              {shelved.map(book => (
                <li key={book.id}>
                  {/* The button stays put while the book in it floats, so that the pointer doesn't lose it. */}
                  <button type="button" className="book" title={describe(book)} aria-label={describe(book)}
                    onClick={() => setOpenId(book.id)}>
                    {/* Books you are reading face you; the others show their spine. */}
                    {status === 'reading' ? <BookCover book={book} /> : <BookSpine book={book} />}
                  </button>
                </li>
              ))}
              <li>
                <button type="button" className={status === 'reading' ? 'slot wide-slot' : 'slot'}
                  aria-label={`Add a book to ${BOOK_STATUS[status]}`} onClick={() => setAdding(status)}>
                  <b>+</b><span>Add book</span>
                </button>
              </li>
              <li className="decor" aria-hidden><Pixels art={SHELF_DECOR[DECOR[status]]} size={4} className={DECOR[status]} /></li>
            </ul>
          </section>
        ))}
      </div>
      {open && <BookDialog book={open} onClose={() => setOpenId(null)} />}
      {adding && <NewBookDialog status={adding} onClose={() => setAdding(null)} />}
    </div>
  );
}
