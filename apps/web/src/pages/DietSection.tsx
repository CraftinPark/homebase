import {
  MACROS, MEALS, PENGUIN, addDays, deleteFood, dietWeek, foodArt, foodsOn, mealAt, saveFood, setDietTarget, today, totalOf, usualFoods, type Food, type Meal, type Nutrition,
} from '@homebase/core';
import { useEffect, useState } from 'react';
import { Pixels } from '../Pixels';
import { updateAndEarn } from '../rewards';
import { store, useData } from '../store';
import { Dialog } from './Dialog';
import { FoodForm, NutritionFields, readNutrition } from './FoodForm';
import { onSubmit } from './fields';

const formatDay = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString(undefined, { ...options, timeZone: 'UTC' });
const describe = (n: Nutrition) => [`${n.kcal.toLocaleString()} kcal`, ...MACROS.map(m => `${m.label} ${n[m.id]} g`)].join('\n');

function Meter({ id, label, value, target, unit }: { id: string; label: string; value: number; target: number; unit: string }) {
  const left = Math.round(target - value);
  return (
    <div className={`meter ${id}${target > 0 && left < 0 ? ' over' : ''}`}>
      <span>{label}</span>
      <b>{Math.round(value).toLocaleString()} <small>{unit}</small></b>
      {target > 0 && (
        <>
          <div className="bar"><div style={{ width: `${Math.min(100, value / target * 100)}%` }} /></div>
          <span>{Math.abs(left).toLocaleString()} {left >= 0 ? 'left' : 'over'} of {target.toLocaleString()}</span>
        </>
      )}
    </div>
  );
}

function Week({ date, onPick }: { date: string; onPick: (date: string) => void }) {
  const { foods, dietTarget } = useData();
  const { days, tracked, average } = dietWeek(foods, date);
  const target = dietTarget?.kcal ?? 0;
  const top = Math.max(1, target, ...days.map(d => d.kcal)) * 1.05;
  return (
    <section className="drawer">
      <h2>Week of {formatDay(days[0].date, { month: 'short', day: 'numeric' })}</h2>
      <p>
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
              <div className={target > 0 && d.kcal > target ? 'milk over' : 'milk'} style={{ height: `${d.kcal / top * 100}%` }} />
              {target > 0 && <i style={{ bottom: `${target / top * 100}%` }} />}
            </div>
            {formatDay(d.date, { weekday: 'short' })}
          </button>
        ))}
      </div>
    </section>
  );
}

function FoodDialog({ date, food, meal, onClose }: { date: string; food: Food | null; meal?: Meal; onClose: () => void }) {
  useEffect(() => {
    if (!food) document.querySelector<HTMLInputElement>('.food-form [name=name]')?.focus();
  }, [food]);
  return (
    <Dialog title={food ? food.name : 'What did you eat?'} onClose={onClose}>
      <FoodForm date={date} food={food} meal={meal} onDone={onClose} />
      {food && (
        <button type="button" className="delete" onClick={() => {
          if (!confirm(`Delete "${food.name}"?`)) return;
          store.update(d => deleteFood(d, food.id));
          onClose();
        }}>Delete food</button>
      )}
    </Dialog>
  );
}

function TargetDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="Daily targets" onClose={onClose}>
      <form className="target-form" onSubmit={onSubmit(f => {
        store.update(d => setDietTarget(d, readNutrition(f)));
        onClose();
      })}>
        <NutritionFields values={useData().dietTarget} />
        <button className="primary">Save targets</button>
      </form>
      <p className="muted">Leave calories empty to work them out from the macros, here and when you add food.</p>
    </Dialog>
  );
}

const servings = (n = 1) => (n === 1 ? '' : ` ×${n}`);

// The foods of one meal, on a shelf of their own.
function Shelf({ label, foods, onEdit, onAdd }: { label: string; foods: Food[]; onEdit: (food: Food) => void; onAdd?: () => void }) {
  return (
    <section>
      <h2>{label}{foods.length > 0 && <small>{totalOf(foods).kcal.toLocaleString()} kcal</small>}</h2>
      <ul className="rack">
        {foods.map(f => (
          <li key={f.id}>
            <button type="button" className="food" title={describe(f)} aria-label={`Edit ${f.name}, ${describe(f)}`} onClick={() => onEdit(f)}>
              <Pixels art={foodArt(f.name)} size={4} />
              <b>{f.name}{servings(f.servings)}</b>
              <span>{f.kcal.toLocaleString()} kcal</span>
            </button>
          </li>
        ))}
        {onAdd && <li><button type="button" className="food new" aria-label={`Add food to ${label}`} onClick={onAdd}><i>+</i><b>Add food</b></button></li>}
      </ul>
    </section>
  );
}

export function DietSection() {
  const { foods, dietTarget } = useData();
  const [date, setDate] = useState(today());
  const [dialog, setDialog] = useState<Meal | 'targets' | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const eaten = foodsOn(foods, date);
  const total = totalOf(eaten);
  const editing = eaten.find(f => f.id === editId);
  const usual = usualFoods(foods);
  const noMeal = eaten.filter(f => !f.meal); // from before there were meals
  const edit = (food: Food) => setEditId(food.id);

  return (
    <div className="fridge">
      <section className="freezer">
        <div className="row day">
          <button type="button" aria-label="Day before" onClick={() => setDate(addDays(date, -1))}>‹</button>
          <strong>{date === today() ? 'Today' : formatDay(date, { weekday: 'short', month: 'short', day: 'numeric' })}</strong>
          <button type="button" aria-label="Day after" disabled={date >= today()} onClick={() => setDate(addDays(date, 1))}>›</button>
          <input type="date" aria-label="Day" value={date} max={today()} onChange={e => e.target.value && setDate(e.target.value)} />
          {date !== today() && <button type="button" onClick={() => setDate(today())}>Today</button>}
          <button type="button" className="targets" onClick={() => setDialog('targets')}>{dietTarget ? 'Targets' : 'Set targets'}</button>
        </div>
        <div className="display">
          <Meter id="kcal" label="Calories" value={total.kcal} target={dietTarget?.kcal ?? 0} unit="kcal" />
          {MACROS.map(m => <Meter key={m.id} id={m.id} label={m.label} value={total[m.id]} target={dietTarget?.[m.id] ?? 0} unit="g" />)}
        </div>
      </section>
      <div className="inside">
        <div className="meal-shelves">
          {MEALS.map(m => (
            <Shelf key={m.id} label={m.label} foods={eaten.filter(f => f.meal === m.id)} onEdit={edit} onAdd={() => setDialog(m.id)} />
          ))}
        </div>
        {noMeal.length > 0 && <Shelf label="No meal yet" foods={noMeal} onEdit={edit} />}
        {usual.length > 0 && (
          <section>
            <h2>Your usuals<small>click to add</small></h2>
            <ul className="rack">
              {usual.map(f => (
                <li key={f.name}>
                  <button type="button" className="food usual" title={`${describe(f)}\nper serving`} aria-label={`Add ${f.name}${servings(f.servings)}`}
                    onClick={e => updateAndEarn(d => saveFood(d, { ...f, date, meal: date === today() ? mealAt(new Date().getHours()) : f.meal }), e.currentTarget)}>
                    <Pixels art={foodArt(f.name)} size={4} />
                    <b>{f.name}{servings(f.servings)}</b>
                  </button>
                </li>
              ))}
              <li className="decor" aria-hidden><Pixels art={PENGUIN} size={4} className="penguin" /></li>
            </ul>
          </section>
        )}
        <Week date={date} onPick={setDate} />
      </div>
      {dialog && dialog !== 'targets' && <FoodDialog date={date} food={null} meal={dialog} onClose={() => setDialog(null)} />}
      {editing && <FoodDialog date={date} food={editing} onClose={() => setEditId(null)} />}
      {dialog === 'targets' && <TargetDialog onClose={() => setDialog(null)} />}
    </div>
  );
}
