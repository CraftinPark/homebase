import { PAGES, VIEWS, type Page, type View } from '@homebase/core';

// The address says which room you are in and what is open there, such as #/health/chart.
export const pageHref = (page: Page) => (page === 'home' ? '#/' : `#/${page}`);
const viewHref = (view: View) => `#/${VIEWS[view].page}/${view}`;

export const currentView = (): View | null =>
  (Object.keys(VIEWS) as View[]).find(v => viewHref(v) === location.hash) ?? null;

export function currentPage(): Page {
  const view = currentView();
  return view ? VIEWS[view].page : PAGES.find(p => pageHref(p.id) === location.hash)?.id ?? 'home';
}

// Walking around replaces the address, so that Back doesn't retrace every step.
export const replacePage = (page: Page) => location.replace(pageHref(page));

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
  else replacePage(currentPage());
}

export function onPageChange(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}
