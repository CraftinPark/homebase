import {
  MACROS, addDays, deleteFood, dietWeek, foodsOn, knownFoods, saveFood, setDietTarget, today, totalOf,
  type Food, type Nutrition,
} from '@homebase/core';
import { useState, type ChangeEvent } from 'react';
import { store, useData } from '../store';
import { onSubmit } from './fields';

const FIELDS = ['kcal', 'protein', 'carbs', 'fat'] as const;
const formatDay = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString(undefined, { ...options, timeZone: 'UTC' });
const readNutrition = (f: FormData): Nutrition => ({
  kcal: Number(f.get('kcal')), protein: Number(f.get('protein')), carbs: Number(f.get('carbs')), fat: Number(f.get('fat')),
});

function NutritionFields({ values }: { values?: Nutrition | null }) {
  return FIELDS.map(id => (
    <label key={id}>{id === 'kcal' ? 'Calories' : `${MACROS.find(m => m.id === id)!.label} (g)`}
      <input name={id} type="number" min="0" step="any" inputMode="decimal" defaultValue={values?.[id] || ''} />
    </label>
  ));
}

function Progress({ label, value, target, unit, big }: {
  label: string; value: number; target: number; unit: string; big?: boolean;
}) {
  const left = Math.round(target - value);
  return (
    <div>
      <div className="muted">{label}</div>
      <div className={big ? 'stat' : undefined}>{Math.round(value).toLocaleString()} {unit}</div>
      {target > 0 && (
        <>
          <div className="bar"><div style={{ width: `${Math.min(100, value / target * 100)}%` }} /></div>
          <div className="muted">{Math.abs(left).toLocaleString()} {left >= 0 ? 'left' : 'over'} of {target.toLocaleString()}</div>
        </>
      )}
    </div>
  );
}

function FoodForm({ date, food, onDone }: { date: string; food: Food | null; onDone: () => void }) {
  const { foods } = useData();
  const known = knownFoods(foods);

  // A food eaten before fills in its numbers.
  function onName(e: ChangeEvent<HTMLInputElement>) {
    const match = known.find(f => f.name.toLowerCase() === e.target.value.trim().toLowerCase());
    const form = e.target.form;
    if (!match || !form || food) return;
    for (const id of FIELDS) (form.elements.namedItem(id) as HTMLInputElement).value = String(match[id] || '');
  }

  return (
    <form className="food-form" onSubmit={onSubmit(f => {
      store.update(d => saveFood(d, { date, name: String(f.get('name')), ...readNutrition(f) }, food?.id));
      onDone();
    })}>
      <label className="name">Food
        <input name="name" required list="known-foods" autoComplete="off" defaultValue={food?.name} onChange={onName} />
      </label>
      <datalist id="known-foods">{known.slice(0, 200).map(f => <option key={f.id} value={f.name} />)}</datalist>
      <NutritionFields values={food} />
      <button className="primary">{food ? 'Save' : 'Add food'}</button>
      {food && <button type="button" onClick={onDone}>Cancel</button>}
    </form>
  );
}

function Week({ date, onPick }: { date: string; onPick: (date: string) => void }) {
  const { foods, dietTarget } = useData();
  const { days, tracked, average } = dietWeek(foods, date);
  const target = dietTarget?.kcal ?? 0;
  const top = Math.max(1, target, ...days.map(d => d.kcal)) * 1.05;
  return (
    <>
      <h3>Week of {formatDay(days[0].date, { month: 'short', day: 'numeric' })}</h3>
      <p className="muted">
        {tracked === 0 ? 'Nothing tracked this week.' : `Average of ${tracked} tracked ${tracked === 1 ? 'day' : 'days'}: `
          + `${average.kcal.toLocaleString()} kcal · ${MACROS.map(m => `${m.label.toLowerCase()} ${average[m.id]} g`).join(' · ')}`}
        {target > 0 && ' · dashed line: target'}
      </p>
      <div className="week">
        {days.map(d => (
          <button key={d.date} type="button" aria-pressed={d.date === date} disabled={d.date > today()} onClick={() => onPick(d.date)}
            title={MACROS.map(m => `${m.label} ${Math.round(d[m.id])} g`).join('\n')}>
            {d.tracked ? d.kcal.toLocaleString() : '–'}
            <div className="column">
              <div style={{ height: `${d.kcal / top * 100}%` }} />
              {target > 0 && <i style={{ bottom: `${target / top * 100}%` }} />}
            </div>
            {formatDay(d.date, { weekday: 'short' })}
          </button>
        ))}
      </div>
    </>
  );
}

export function DietSection() {
  const { foods, dietTarget } = useData();
  const [date, setDate] = useState(today());
  const [editId, setEditId] = useState<string | null>(null);
  const [added, setAdded] = useState(0); // a new key gives an empty form
  const eaten = foodsOn(foods, date);
  const total = totalOf(eaten);
  const editing = eaten.find(f => f.id === editId) ?? null;

  function pick(day: string) {
    setDate(day);
    setEditId(null);
  }

  return (
    <section>
      <h2>Diet</h2>
      <div className="row day">
        <button type="button" aria-label="Day before" onClick={() => pick(addDays(date, -1))}>‹</button>
        <strong>{date === today() ? 'Today' : formatDay(date, { weekday: 'short', month: 'short', day: 'numeric' })}</strong>
        <button type="button" aria-label="Day after" disabled={date >= today()} onClick={() => pick(addDays(date, 1))}>›</button>
        <input type="date" aria-label="Day" value={date} max={today()} onChange={e => e.target.value && pick(e.target.value)} />
        {date !== today() && <button type="button" onClick={() => pick(today())}>Today</button>}
      </div>
      <div className="nutrition">
        <Progress big label="Calories" value={total.kcal} target={dietTarget?.kcal ?? 0} unit="kcal" />
        {MACROS.map(m => <Progress key={m.id} label={m.label} value={total[m.id]} target={dietTarget?.[m.id] ?? 0} unit="g" />)}
      </div>
      <FoodForm key={`${date} ${editing?.id ?? added}`} date={date} food={editing} onDone={() => {
        setEditId(null);
        setAdded(n => n + 1);
      }} />
      {eaten.length > 0 && (
        <table className="foods">
          <thead><tr><th>Food</th><th>kcal</th>{MACROS.map(m => <th key={m.id}>{m.label}</th>)}<th /></tr></thead>
          <tbody>
            {eaten.map(f => (
              <tr key={f.id}>
                <td>{f.name}</td>
                <td>{f.kcal.toLocaleString()}</td>
                {MACROS.map(m => <td key={m.id}>{f[m.id]}</td>)}
                <td>
                  <button type="button" aria-label={`Edit ${f.name}`} onClick={() => setEditId(f.id)}>✎</button>
                  <button type="button" aria-label={`Delete ${f.name}`} onClick={() => {
                    if (confirm(`Delete "${f.name}"?`)) store.update(d => deleteFood(d, f.id));
                  }}>✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Week date={date} onPick={pick} />
      <details open={!dietTarget}>
        <summary>Daily targets</summary>
        <form key={JSON.stringify(dietTarget)} className="target-form"
          onSubmit={onSubmit(f => store.update(d => setDietTarget(d, readNutrition(f))))}>
          <NutritionFields values={dietTarget} />
          <button>Save targets</button>
        </form>
        <p className="muted">Leave calories empty to work them out from the macros, here and when you add food.</p>
      </details>
    </section>
  );
}
