import { PAGES, type Page } from '@homebase/core';
import { useState, useSyncExternalStore } from 'react';
import { currentPage, onPageChange, pageHref } from './navigation';
import { BooksPage } from './pages/BooksPage';
import { HealthPage } from './pages/HealthPage';
import { World } from './world/World';

const PANELS: Partial<Record<Page, () => React.JSX.Element>> = { books: BooksPage, health: HealthPage };

export function App() {
  const page = useSyncExternalStore(onPageChange, currentPage);
  // Keep the last panel's content while it slides away.
  const [panel, setPanel] = useState(page);
  const open = page in PANELS;
  if (open && panel !== page) setPanel(page);
  const Panel = PANELS[panel];

  return (
    <>
      <nav aria-label="Pages">
        {PAGES.map(({ id, label }) => (
          <a key={id} href={pageHref(id)} aria-current={id === page ? 'page' : undefined}>{label}</a>
        ))}
      </nav>
      <div className="stage">
        <World />
        <main key={panel} className={open ? 'panel open' : 'panel'} inert={!open}>{Panel && <Panel />}</main>
      </div>
    </>
  );
}
