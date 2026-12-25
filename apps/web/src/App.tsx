import { VIEWS, type View } from '@homebase/core';
import { useSyncExternalStore } from 'react';
import { currentView, onViewChange, openView, viewHref } from './navigation';
import { ChartView } from './views/ChartView';
import { ComputerView } from './views/ComputerView';
import { GoalsView } from './views/GoalsView';
import { ScaleView } from './views/ScaleView';
import { ShelfView } from './views/ShelfView';
import { World } from './world/World';

const VIEW_COMPONENTS: Record<View, () => React.JSX.Element> = {
  computer: ComputerView, shelf: ShelfView, scale: ScaleView, chart: ChartView, goals: GoalsView,
};

const LINKS: View[] = ['shelf', 'chart', 'goals'];

export function App() {
  const view = useSyncExternalStore(onViewChange, currentView);
  const ViewComponent = view && VIEW_COMPONENTS[view];

  return (
    <>
      <nav aria-label="Shortcuts">
        {LINKS.map(id => (
          <a key={id} href={viewHref(id)} onClick={e => {
            e.preventDefault();
            openView(id);
          }}>{VIEWS[id].link}</a>
        ))}
      </nav>
      <main><World /></main>
      {ViewComponent && <ViewComponent key={view} />}
    </>
  );
}
