import { PAGES, type Page } from '@homebase/core';

export const pageHref = (page: Page) => (page === 'home' ? '#/' : `#/${page}`);
export const currentPage = (): Page => PAGES.find(p => pageHref(p.id) === location.hash)?.id ?? 'home';
export const openPage = (page: Page) => { location.hash = pageHref(page); };
