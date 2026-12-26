import { PAGES, type Use } from '@homebase/core';
import { useLayoutEffect, useRef, useState } from 'react';
import { toggleMusic, usePlaying } from '../music';

// The name over an object under the mouse. All numbers are in percent of the room.
export interface Tip {
  use: Use;
  x: number; y: number; // what it points down at
  side?: number; // the right edge of another object, which it points at too
}

// The pointer of a speech bubble, 2 CSS pixels per art pixel. Its first row opens the border of the bubble.
function Pointer({ x, y, kind = '' }: { x?: number; y?: number; kind?: 'side' | 'out' | '' }) {
  return (
    <svg className={`pointer ${kind}`} style={x === undefined ? undefined : { left: `${x}%`, top: `${y}%` }} width="14" height="8" viewBox="0 0 7 4"
      shapeRendering="crispEdges" aria-hidden="true">
      <path className="line" d="M0 0h7v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z" />
      <path className="fill" d="M1 0h5v1h-1v1h-1v1h-1v-1h-1v-1h-1z" />
    </svg>
  );
}

export function ThingName({ tip: { use, x, y, side }, shown }: { tip: Tip; shown: boolean }) {
  const playing = usePlaying();
  const bubble = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    // It also changes when the font has loaded.
    const measure = () => setWidth(bubble.current!.offsetWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(bubble.current!);
    return () => watch.disconnect();
  }, []);
  const label = use === 'music' ? (playing ? '❚❚ Pause music' : '▶ Play music') : use === 'sleep' ? 'Sleep' : PAGES.find(p => p.id === use)!.label;
  // Beside the other object if there is one, else in the middle, but not over the edge of what is visible of the room.
  const half = `${width / 2}px`;
  const middle = side === undefined ? `${x}%` : `${side}% + 9px + ${half}`;
  const place = { left: `clamp(var(--seen-from, 0px) + var(--gap) + ${half}, ${middle}, var(--seen-from, 0px) + var(--room-width, 100%) - var(--gap) - ${half})` };
  return (
    <div className={shown ? 'thing-name shown' : 'thing-name'} data-x={x}>
      <div ref={bubble} className="bubble" style={{ ...place, top: `calc(${y}% - 8px)` }}>
        {use === 'music'
          // It doesn't take the focus, so that Space and the arrow keys keep working in the room.
          ? <button type="button" tabIndex={-1} onPointerDown={e => e.preventDefault()} onMouseDown={e => e.preventDefault()} onClick={toggleMusic}>
              {label}
            </button>
          : <span aria-hidden>{label}</span>}
        <Pointer kind="out" />
      </div>
      <Pointer x={x} y={y} />
      {side !== undefined && <Pointer x={side} y={y} kind="side" />}
    </div>
  );
}
