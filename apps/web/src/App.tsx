import { PAGES, type View } from '@homebase/core';
import { useSyncExternalStore } from 'react';
import { currentPage, currentView, onPageChange, pageHref } from './navigation';
import { ChartView } from './views/ChartView';
import { ComputerView } from './views/ComputerView';
import { GoalsView } from './views/GoalsView';
import { ScaleView } from './views/ScaleView';
import { ShelfView } from './views/ShelfView';
import { World } from './world/World';

const VIEW_COMPONENTS: Record<View, () => React.JSX.Element> = {
  computer: ComputerView, shelf: ShelfView, scale: ScaleView, chart: ChartView, goals: GoalsView,
};

export function App() {
  const page = useSyncExternalStore(onPageChange, currentPage);
  const view = useSyncExternalStore(onPageChange, currentView);
  const ViewComponent = view && VIEW_COMPONENTS[view];

  return (
    <>
      <nav aria-label="Rooms">
        {PAGES.map(({ id, label }) => (
          <a key={id} href={pageHref(id)} aria-current={id === page ? 'page' : undefined}>{label}</a>
        ))}
      </nav>
      <main><World /></main>
      {ViewComponent && <ViewComponent key={view} />}
    </>
  );
}
