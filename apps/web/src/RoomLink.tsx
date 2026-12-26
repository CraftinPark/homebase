import { PAGE_ART } from '@homebase/core';
import { pageHref } from './navigation';
import { Pixels } from './Pixels';

// The way back from every page, always in the same corner of the bar at the top.
export function RoomLink({ here }: { here: boolean }) {
  return (
    <a className="home room-link" href={pageHref('home')} aria-current={here ? 'page' : undefined} aria-label={here ? 'Room' : 'Back to room'}
      title={here ? undefined : 'Back to room (Esc)'}>
      <Pixels art={PAGE_ART.home} size={2} />
      {here ? <span>Room</span> : <span><span className="long">Back to </span>room</span>}
    </a>
  );
}
