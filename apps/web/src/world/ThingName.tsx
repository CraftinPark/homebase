import { PAGES, type Use } from '@homebase/core';
import { toggleMusic, usePlaying } from '../music';

// The name over an object under the mouse. All numbers are in percent of the room.
export interface Tip {
  use: Use;
  x: number; y: number; // what it points down at
  side?: number; // the right edge of another object, which it points at too
}

// The pointer of a speech bubble, 2 CSS pixels per art pixel. Its first row opens the border of the bubble.
function Pointer({ x, y, side = false }: { x: number; y: number; side?: boolean }) {
  return (
    <svg className={side ? 'pointer side' : 'pointer'} style={{ left: `${x}%`, top: `${y}%` }} width="14" height="8" viewBox="0 0 7 4"
      shapeRendering="crispEdges" aria-hidden="true">
      <path className="line" d="M0 0h7v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z" />
      <path className="fill" d="M1 0h5v1h-1v1h-1v1h-1v-1h-1v-1h-1z" />
    </svg>
  );
}

export function ThingName({ tip: { use, x, y, side }, shown }: { tip: Tip; shown: boolean }) {
  const playing = usePlaying();
  // Beside the other object if there is one, else in the middle, but not over the edge of the room.
  const place = side === undefined ? { left: `min(${x}%, 100% - 70px)` } : { left: `calc(${side}% + 9px)`, translate: '0 -100%' };
  return (
    <div className={shown ? 'thing-name shown' : 'thing-name'}>
      <div className="bubble" style={{ ...place, top: `calc(${y}% - 8px)` }}>
        {use === 'music'
          // It doesn't take the focus, so that Space and the arrow keys keep working in the room.
          ? <button type="button" tabIndex={-1} onPointerDown={e => e.preventDefault()} onMouseDown={e => e.preventDefault()} onClick={toggleMusic}>
              {playing ? '❚❚ Pause music' : '▶ Play music'}
            </button>
          : <span aria-hidden>{PAGES.find(p => p.id === use)?.label}</span>}
      </div>
      <Pointer x={x} y={y} />
      {side !== undefined && <Pointer x={side} y={y} side />}
    </div>
  );
}
