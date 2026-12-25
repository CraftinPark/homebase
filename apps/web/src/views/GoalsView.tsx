import { addGoal, changeGoal, deleteGoal, goalProgress, type Goal } from '@homebase/core';
import { closeView } from '../navigation';
import { store, useData } from '../store';
import { Dialog } from './Dialog';
import { onSubmit } from './fields';

function GoalCard({ goal }: { goal: Goal }) {
  const { percent, text } = goalProgress(goal);
  const change = (by: number) => store.update(d => changeGoal(d, goal.id, by));
  return (
    <li>
      <div className="row">
        <div className="grow">
          <div>{goal.name}</div>
          <div className="muted">{text}</div>
        </div>
        <button aria-label={`One less: ${goal.name}`} onClick={() => change(-1)}>−</button>
        <button aria-label={`One more: ${goal.name}`} onClick={() => change(1)}>+</button>
        <button aria-label={`Delete ${goal.name}`} onClick={() => {
          if (confirm(`Delete "${goal.name}"?`)) store.update(d => deleteGoal(d, goal.id));
        }}>✕</button>
      </div>
      <div className="bar"><div style={{ width: `${percent}%` }} /></div>
    </li>
  );
}

export function GoalsView() {
  const { goals } = useData();
  return (
    <Dialog title="Fitness goals" onClose={closeView}>
      {goals.length > 0 && <ul className="cards">{goals.map(g => <GoalCard key={g.id} goal={g} />)}</ul>}
      <form key={goals.length} onSubmit={onSubmit(f => store.update(d => addGoal(d, {
        name: String(f.get('name')), target: Number(f.get('target')), unit: String(f.get('unit')),
      })))}>
        <label>Goal<input name="name" required placeholder="Run 100 km" autoComplete="off" /></label>
        <label>Target<input name="target" type="number" min="0.1" step="any" required placeholder="100" inputMode="decimal" /></label>
        <label>Unit<input name="unit" placeholder="km" autoComplete="off" /></label>
        <button className="primary">Add goal</button>
      </form>
    </Dialog>
  );
}
