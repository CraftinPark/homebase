import { SMALL_STAR, bookLook, chapterProgress, isPartlyRead, type Book } from '@homebase/core';
import type { CSSProperties } from 'react';
import { Pixels } from '../Pixels';

function colors(book: Book) {
  const { base, dark, light, ink } = bookLook(book);
  return { '--base': base, '--dark': dark, '--light': light, '--ink': ink } as CSSProperties;
}

export function BookCover({ book }: { book: Book }) {
  const { percent, total } = chapterProgress(book);
  return (
    <span className="cover" style={colors(book)}>
      <b>{book.title}</b>
      <Pixels art={bookLook(book).emblem} size={4} />
      <small>{book.author}</small>
      {total > 0 && <span className="progress"><i style={{ width: `${percent}%` }} /></span>}
    </span>
  );
}

export function BookSpine({ book }: { book: Book }) {
  const { height, width, bands, emblem } = bookLook(book);
  const { done, total, percent } = chapterProgress(book);
  return (
    <span className={`spine bands-${bands}`} style={{ ...colors(book), height: height + 16, width }}>
      <span className="text"><b>{book.title}</b><small>{book.author}</small></span>
      {book.rating > 0
        ? <span className="score"><Pixels art={SMALL_STAR} size={2} />{book.rating}</span>
        : <Pixels art={emblem} size={2} />}
      {/* Only on books that weren't read to the end. */}
      {isPartlyRead(book) && (
        <span className="part">
          {total < 100 ? `${done}/${total}` : `${Math.floor(percent)}%`}
          <span><i style={{ width: `${percent}%` }} /></span>
        </span>
      )}
    </span>
  );
}
