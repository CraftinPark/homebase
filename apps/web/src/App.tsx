import { PAGES, type Page } from '@homebase/core';
import { useSyncExternalStore, type ComponentType } from 'react';
import { BooksPage } from './pages/BooksPage';
import { HealthPage } from './pages/HealthPage';
import { RoomPage } from './room/RoomPage';
import { currentPage, pageHref } from './navigation';

const VIEWS: Record<Page, ComponentType> = { home: RoomPage, books: BooksPage, health: HealthPage };

function onHashChange(listener: () => void) {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
}

export function App() {
  const page = useSyncExternalStore(onHashChange, currentPage);
  const View = VIEWS[page];
  return (
    <>
      <nav aria-label="Pages">
        {PAGES.map(({ id, label }) => (
          <a key={id} href={pageHref(id)} aria-current={id === page ? 'page' : undefined}>{label}</a>
        ))}
      </nav>
      <main key={page}><View /></main>
    </>
  );
}
