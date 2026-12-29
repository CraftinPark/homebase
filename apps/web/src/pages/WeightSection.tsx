import {
  addDays, deleteWeight, formatChange, formatWeight, fromKg, logWeight, setWeightGoal, today, weekStart, weeklyAverages,
  weightSummary, type WeightUnit,
} from '@homebase/core';
import { useState } from 'react';
import { updateAndEarn } from '../rewards';
import { store, useData } from '../store';
import { onSubmit } from './fields';
import { WeightGraph } from './WeightGraph';

const RANGES = [{ label: '3 months', weeks: 13 }, { label: '1 year', weeks: 52 }, { label: 'All', weeks: Infinity }];

function Weeks() {
  const { weights, unit } = useData();
  const weeks = weeklyAverages(weights);
  return (
    <details>
      <summary>All weeks ({weeks.length})</summary>
      <table>
        <thead><tr><th>Week of</th><th>Average</th><th>Change</th><th>Days</th></tr></thead>
        <tbody>
          {weeks.map((w, i) => (
            <tr key={w.start}>
              <td>{w.start}</td>
              <td>{formatWeight(w.kg, unit)}</td>
              <td>{i > 0 && formatChange(weeks[i - 1].kg, w.kg, unit)}</td>
              <td>{w.days}</td>
            </tr>
          )).reverse()}
        </tbody>
      </table>
    </details>
  );
}

function Days() {
  const { weights, unit } = useData();
  return (
    <details>
      <summary>Single days ({weights.length})</summary>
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
  );
}

function Settings() {
  const { weightGoal, unit } = useData();
  return (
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
  );
}

function WeekSummary() {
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

function WeighIn() {
  const { unit, weights } = useData();
  return (
    <form key={JSON.stringify(weights)} onSubmit={onSubmit((f, button) =>
      updateAndEarn(d => logWeight(d, String(f.get('date')), Number(f.get('weight'))), button))}>
      <label>Weight ({unit})<input name="weight" type="number" step="0.1" min="1" required inputMode="decimal" /></label>
      <label>Date<input name="date" type="date" required defaultValue={today()} max={today()} /></label>
      <button className="primary">Log weight</button>
    </form>
  );
}

export function WeightSection() {
  const { weights, weightGoal, unit } = useData();
  const [range, setRange] = useState(RANGES[0]);
  const from = range.weeks === Infinity ? '' : addDays(weekStart(today()), -7 * (range.weeks - 1));
  const shown = weights.filter(w => w.date >= from);

  return (
    <section className="weight">
      <h2>Weight</h2>
      <div className="row spread">
        <div className="scale"><WeekSummary /></div>
        <WeighIn />
      </div>
      {weights.length > 0 && (
        <>
          {shown.length > 0
            ? <WeightGraph weights={shown} goal={weightGoal} unit={unit} />
            : <p className="muted">Nothing to show for this time yet.</p>}
          <div className="row ranges" role="group" aria-label="Time shown">
            {RANGES.map(r => (
              <button key={r.label} type="button" aria-pressed={r === range} onClick={() => setRange(r)}>{r.label}</button>
            ))}
          </div>
          <Weeks />
          <Days />
        </>
      )}
      <Settings />
    </section>
  );
}
