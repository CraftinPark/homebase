import { ALBUMS, albumFacts, albumOf, nextTrack, previousTrack, trackLength, type Cover } from '@homebase/core';
import { useRef, type MouseEvent } from 'react';
import { playTrack, toggleMusic, usePlaying, useTrack } from './music';

const keepFocus = (e: MouseEvent) => e.preventDefault(); // so that Space and the arrow keys keep working in the room

function CoverArt({ cover: { colors, rows }, size }: { cover: Cover; size: number }) {
  return (
    <svg className="album-cover" width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      {Object.entries(colors).map(([letter, color]) => (
        <path key={letter} fill={color} d={rows.flatMap((row, y) => [...row].map((c, x) => (c === letter ? `M${x} ${y}h1v1h-1z` : ''))).join('')} />
      ))}
    </svg>
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 7 7" width="14" height="14" shapeRendering="crispEdges" aria-hidden="true"><path d={d} /></svg>
);

// What the record player plays, on every page while it does. The title opens the list of all albums.
export function NowPlaying() {
  const playing = usePlaying(), track = useTrack();
  const list = useRef<HTMLDialogElement>(null);
  if (!playing) return null;
  const album = albumOf(track);
  return (
    <div className="now-playing" role="group" aria-label="Music">
      <button type="button" className="title" onMouseDown={keepFocus} onClick={() => list.current!.showModal()} title="Choose an album or a track">
        <CoverArt cover={album.cover} size={32} />
        <span>{track.title}<small>{album.title}</small></span>
      </button>
      <button type="button" onMouseDown={keepFocus} onClick={() => playTrack(previousTrack(track))} aria-label="Previous track" title="Previous track">
        <Icon d="M7 0H6v1H5v1H4v1H3v1h1v1h1v1h1v1h1zM0 0h2v7H0z" />
      </button>
      <button type="button" onMouseDown={keepFocus} onClick={() => playTrack(nextTrack(track))} aria-label="Next track" title="Next track">
        <Icon d="M0 0h1v1h1v1h1v1h1v1H3v1H2v1H1v1H0zM5 0h2v7H5z" />
      </button>
      <button type="button" onMouseDown={keepFocus} onClick={toggleMusic} aria-label="Turn the music off" title="Turn the music off">
        <Icon d="M0 0h7v7H0z" />
      </button>
      <dialog ref={list} className="albums" aria-label="Albums" onClick={e => { if (e.target === e.currentTarget) list.current!.close(); }}>
        <div>
          {ALBUMS.map(a => (
            <section key={a.title}>
              <button type="button" className="album" aria-label={`Play the album ${a.title}`} aria-current={a === album || undefined}
                onClick={() => { playTrack(a.tracks[0]); list.current!.close(); }}>
                <CoverArt cover={a.cover} size={64} />
                <span>{a.title}<small>{albumFacts(a)}</small></span>
              </button>
              {a.tracks.map(t => (
                <button key={t.id} type="button" className="song" aria-current={t === track || undefined} onClick={() => { playTrack(t); list.current!.close(); }}>
                  <span>{t.title}</span><small>{t.bars ? trackLength(t) : <span role="img" aria-label="Endless" title="Endless">{trackLength(t)}</span>}</small>
                </button>
              ))}
            </section>
          ))}
        </div>
      </dialog>
    </div>
  );
}
