import { PAGES, type Page } from '@homebase/core';

// The address says which page is open, such as #/books.
export const pageHref = (page: Page) => (page === 'home' ? '#/' : `#/${page}`);
export const currentPage = (): Page => PAGES.find(p => pageHref(p.id) === location.hash)?.id ?? 'home';

// Walking around replaces the address, so that Back doesn't retrace every step.
export const replacePage = (page: Page) => location.replace(pageHref(page));

export function onPageChange(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}
