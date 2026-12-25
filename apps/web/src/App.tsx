import { PAGES, type Page } from '@homebase/core';
import { useEffect, useSyncExternalStore } from 'react';
import { currentPage, onPageChange, openPage, pageHref } from './navigation';
import { toggleMusic, usePlaying } from './music';
import { BooksPage } from './pages/BooksPage';
import { DataPage } from './pages/DataPage';
import { HealthPage } from './pages/HealthPage';
import { World } from './world/World';

const PAGE_COMPONENTS: Record<Page, () => React.JSX.Element> = {
  home: World, books: BooksPage, health: HealthPage, data: DataPage,
};

export function App() {
  const page = useSyncExternalStore(onPageChange, currentPage);
  const playing = usePlaying();
  const PageComponent = PAGE_COMPONENTS[page];

  // Escape goes back to the room, unless it closes a dialog or leaves a field.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Escape' || currentPage() === 'home') return;
      if (document.querySelector('dialog[open]') || (e.target as Element).closest?.('input, select, textarea')) return;
      openPage('home');
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <nav aria-label="Pages">
        {PAGES.map(({ id, label }) => (
          <a key={id} href={pageHref(id)} aria-current={id === page ? 'page' : undefined}>{label}</a>
        ))}
        {playing && <button type="button" onClick={toggleMusic} aria-label="Turn the music off" title="Turn the music off">♫ ■</button>}
      </nav>
      <main key={page} className={page}><PageComponent /></main>
    </>
  );
}
