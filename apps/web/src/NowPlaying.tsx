import { ALBUMS, albumOf, nextTrack } from '@homebase/core';
import { useRef, type MouseEvent } from 'react';
import { playTrack, toggleMusic, usePlaying, useTrack } from './music';

const keepFocus = (e: MouseEvent) => e.preventDefault(); // so that Space and the arrow keys keep working in the room

// What the record player plays, on every page while it does. The title opens the list of all tracks.
export function NowPlaying() {
  const playing = usePlaying(), track = useTrack();
  const list = useRef<HTMLDialogElement>(null);
  if (!playing) return null;
  return (
    <div className="now-playing" role="group" aria-label="Music">
      <button type="button" className="title" onMouseDown={keepFocus} onClick={() => list.current!.showModal()} title="Choose a track">
        <i aria-hidden="true"><b /><b /><b /></i>
        <span>{track.title} <small>{albumOf(track).title}</small></span>
      </button>
      <button type="button" onMouseDown={keepFocus} onClick={() => playTrack(nextTrack(track))} aria-label="Next track" title="Next track">
        <svg viewBox="0 0 9 7" width="18" height="14" shapeRendering="crispEdges" aria-hidden="true"><path d="M0 0h1v1h1v1h1v1h1V0h1v1h1v1h1v1h1V0h1v7H8V4H7v1H6v1H5v1H4V4H3v1H2v1H1v1H0z" /></svg>
      </button>
      <button type="button" onMouseDown={keepFocus} onClick={toggleMusic} aria-label="Turn the music off" title="Turn the music off">
        <svg viewBox="0 0 7 7" width="14" height="14" shapeRendering="crispEdges" aria-hidden="true"><path d="M0 0h7v7H0z" /></svg>
      </button>
      <dialog ref={list} className="tracks" aria-label="Tracks" onClick={e => { if (e.target === e.currentTarget) list.current!.close(); }}>
        <div>
          {ALBUMS.map(album => (
            <section key={album.title}>
              <h2>{album.title}</h2>
              {album.tracks.map(t => (
                <button key={t.id} type="button" aria-current={t === track || undefined} onClick={() => { playTrack(t); list.current!.close(); }}>
                  {t.title}
                </button>
              ))}
            </section>
          ))}
        </div>
      </dialog>
    </div>
  );
}
