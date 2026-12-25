import { pageHref } from './navigation';

// The way back from every page, always in the same corner of the bar at the top.
export function RoomLink({ here }: { here: boolean }) {
  return (
    <a className="room-link" href={pageHref('home')} aria-current={here ? 'page' : undefined} aria-label={here ? 'Room' : 'Back to room'}
      title={here ? undefined : 'Back to room (Esc)'}>
      <svg width="20" height="24" viewBox="0 0 10 12" shapeRendering="crispEdges" aria-hidden="true">
        <path fill="#5b3622" d="M1 0h8v12h-8z" />
        <path fill="#a56c42" d="M2 1h6v11h-6z" />
        <path fill="#7a4a2b" d="M3 2h4v3h-4zM3 7h4v4h-4z" />
        <path fill="#f2c14e" d="M7 6h1v1h-1z" />
      </svg>
      {here ? 'Room' : <span><span className="long">Back to </span>room</span>}
    </a>
  );
}
