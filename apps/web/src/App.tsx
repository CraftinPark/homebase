import { PAGES, PAGE_ART, type Page } from '@homebase/core';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { currentPage, onPageChange, openPage, pageHref } from './navigation';
import { NowPlaying } from './NowPlaying';
import { BooksPage } from './pages/BooksPage';
import { FaithPage } from './pages/FaithPage';
import { DataPage } from './pages/DataPage';
import { HealthPage } from './pages/HealthPage';
import { RoutinesPage } from './pages/RoutinesPage';
import { TodosPage } from './pages/TodosPage';
import { Pixels } from './Pixels';
import { RoomLink } from './RoomLink';
import { Status } from './Status';
import { World } from './world/World';

const PAGE_COMPONENTS: Record<Page, () => React.JSX.Element> = {
  home: World, books: BooksPage, faith: FaithPage, health: HealthPage, routines: RoutinesPage, todos: TodosPage, data: DataPage,
};

const FADE_LIMIT_MS = 700; // the page changes by then, even if the browser never says that the fade ended

export function App() {
  const page = useSyncExternalStore(onPageChange, currentPage);
  // The page changes behind a black curtain: it closes, the new page takes the old one's place, and it opens again.
  const [shown, setShown] = useState(page);
  const PageComponent = PAGE_COMPONENTS[shown];
  useEffect(() => {
    if (page === shown) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => setShown(page), calm ? 0 : FADE_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [page, shown]);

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
        <RoomLink here={page === 'home'} />
        {PAGES.filter(p => p.id !== 'home').map(({ id, label }) => (
          <a key={id} className={id} href={pageHref(id)} aria-current={id === page ? 'page' : undefined}><Pixels art={PAGE_ART[id]} size={2} />{label}</a>
        ))}
      </nav>
      <div className="hud"><Status /><NowPlaying /></div>
      <div className="stage">
        <main key={shown} className={shown}><PageComponent /></main>
        <div className={page === shown ? 'curtain' : 'curtain closed'} onTransitionEnd={() => setShown(page)} />
      </div>
      <div className="flights" popover="manual" aria-hidden="true" />
    </>
  );
}
