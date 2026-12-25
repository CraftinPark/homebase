import {
  addGoal, changeGoal, deleteGoal, deleteWeight, formatWeight, fromKg, goalProgress, logWeight, setWeightGoal,
  today, weightSummary, type Goal, type WeightUnit,
} from '@homebase/core';
import type { FormEvent } from 'react';
import { Backup } from '../Backup';
import { store, useData } from '../store';
import { WeightChart } from './WeightChart';

// Hands a submitted form's fields to `save`.
const onSubmit = (save: (fields: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  save(new FormData(e.currentTarget));
};

function WeightSection() {
  const data = useData();
  const { weights, weightGoal, unit } = data;
  const summary = weightSummary(data);
  return (
    <section>
      <h2>Weight</h2>
      {summary && <div className="stat">{summary.latest}</div>}
      {summary?.toGoal && <p className="muted">{summary.toGoal}</p>}
      <form key={JSON.stringify(weights)} onSubmit={onSubmit(f =>
        store.update(d => logWeight(d, String(f.get('date')), Number(f.get('weight')))))}>
        <label>Weight ({unit})<input name="weight" type="number" step="0.1" min="1" required inputMode="decimal" /></label>
        <label>Date<input name="date" type="date" required defaultValue={today()} max={today()} /></label>
        <button className="primary">Log weight</button>
      </form>
      {weights.length > 1 && <WeightChart weights={weights} goal={weightGoal} unit={unit} />}
      {weights.length > 0 && (
        <details>
          <summary>All entries ({weights.length})</summary>
          <table>
            <thead><tr><th>Date</th><th>Weight</th><th /></tr></thead>
            <tbody>
              {[...weights].reverse().map(w => (
                <tr key={w.date}>
                  <td>{w.date}</td>
                  <td>{formatWeight(w.kg, unit)}</td>
                  <td>
                    <button aria-label={`Delete ${w.date}`} onClick={() => {
                      if (confirm(`Delete the entry of ${w.date}?`)) store.update(d => deleteWeight(d, w.date));
                    }}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
      <details>
        <summary>Goal weight and unit</summary>
        <form key={`${weightGoal} ${unit}`} onSubmit={onSubmit(f =>
          store.update(d => setWeightGoal(d, Number(f.get('goal')) || null)))}>
          <label>Goal weight ({unit})
            <input name="goal" type="number" step="0.1" min="1" inputMode="decimal"
              defaultValue={weightGoal ? fromKg(weightGoal, unit).toFixed(1) : ''} />
          </label>
          <label>Unit
            <select value={unit} onChange={e => {
              const next = e.target.value as WeightUnit;
              store.update(d => ({ ...d, unit: next }));
            }}>
              <option>kg</option>
              <option>lb</option>
            </select>
          </label>
          <button>Save goal</button>
        </form>
      </details>
    </section>
  );
}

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

function GoalSection() {
  const { goals } = useData();
  return (
    <section>
      <h2>Fitness goals</h2>
      {goals.length > 0 && <ul className="cards">{goals.map(g => <GoalCard key={g.id} goal={g} />)}</ul>}
      <form key={goals.length} className="goal" onSubmit={onSubmit(f => store.update(d => addGoal(d, {
        name: String(f.get('name')), target: Number(f.get('target')), unit: String(f.get('unit')),
      })))}>
        <label>Goal<input name="name" required placeholder="Run 100 km" autoComplete="off" /></label>
        <label>Target<input name="target" type="number" min="0.1" step="any" required placeholder="100" inputMode="decimal" /></label>
        <label>Unit<input name="unit" placeholder="km" autoComplete="off" /></label>
        <button className="primary">Add goal</button>
      </form>
    </section>
  );
}

export function HealthPage() {
  return (
    <div className="page">
      <h1>Health</h1>
      <WeightSection />
      <GoalSection />
      <Backup />
    </div>
  );
}
