import { logWeight, today, weightSummary } from '@homebase/core';
import { closeView, openView } from '../navigation';
import { store, useData } from '../store';
import { Dialog } from './Dialog';
import { onSubmit } from './fields';

export function WeekSummary() {
  const summary = weightSummary(useData());
  if (!summary) return <p className="muted">No weight logged yet.</p>;
  return (
    <div>
      <div className="muted">{summary.title}, average of {summary.days} {summary.days === 1 ? 'day' : 'days'}</div>
      <div className="stat">{summary.average}</div>
      <div className="muted">{[summary.change, summary.toGoal].filter(Boolean).join(' · ')}</div>
    </div>
  );
}

export function ScaleView() {
  const { unit, weights } = useData();
  const logged = weights.find(w => w.date === today());
  return (
    <Dialog title="Weigh in" onClose={closeView}>
      <form key={JSON.stringify(weights)} onSubmit={onSubmit(f =>
        store.update(d => logWeight(d, String(f.get('date')), Number(f.get('weight')))))}>
        <label>Weight ({unit})
          <input name="weight" className="big" type="number" step="0.1" min="1" required inputMode="decimal" autoFocus />
        </label>
        <label>Date<input name="date" type="date" required defaultValue={today()} max={today()} /></label>
        <button className="primary">{logged ? 'Log again' : 'Log weight'}</button>
      </form>
      <WeekSummary />
      <button type="button" onClick={() => openView('chart')}>See the graph</button>
    </Dialog>
  );
}
