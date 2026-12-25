import { VIEW_NAMES, type View } from '@homebase/core';

// The address says what is open, such as #/chart; #/ is the room.
const ROOM = '#/';
export const viewHref = (view: View) => `#/${view}`;
export const currentView = (): View | null => VIEW_NAMES.find(v => viewHref(v) === location.hash) ?? null;

// Opening a view adds to the history, so that Back closes it.
let openedHere = false;
let closing = false;
window.addEventListener('hashchange', () => {
  closing = false;
  if (!currentView()) openedHere = false;
});

export function openView(view: View) {
  if (currentView()) {
    location.replace(viewHref(view));
  } else {
    openedHere = true;
    location.hash = viewHref(view);
  }
}

export function closeView() {
  if (!currentView() || closing) return;
  closing = true;
  if (openedHere) history.back();
  else location.replace(ROOM);
}

export function onViewChange(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}
