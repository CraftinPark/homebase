import { MACROS, saveFood, perServing, searchFoods, usualFoods, type Food, type FoodMatch, type Nutrition } from '@homebase/core';
import { useRef, useState, type KeyboardEvent } from 'react';
import { store, useData } from '../store';
import { onSubmit } from './fields';

export const NUTRIENTS = ['kcal', 'protein', 'carbs', 'fat'] as const;
export const readNutrition = (f: FormData): Nutrition => ({
  kcal: Number(f.get('kcal')), protein: Number(f.get('protein')), carbs: Number(f.get('carbs')), fat: Number(f.get('fat')),
});

export function NutritionFields({ values }: { values?: Nutrition | null }) {
  return NUTRIENTS.map(id => (
    <label key={id}>{id === 'kcal' ? 'Calories' : `${MACROS.find(m => m.id === id)!.label} (g)`}
      <input name={id} type="number" min="0" step="any" inputMode="decimal" defaultValue={values?.[id] || ''} />
    </label>
  ));
}

// The foods you eat most, to add with one click.
export function Usuals({ date }: { date: string }) {
  const usual = usualFoods(useData().foods);
  if (usual.length === 0) return null;
  return (
    <div className="usuals" role="group" aria-label="Add one of your usual foods">
      <span className="muted">Your usuals:</span>
      {usual.map(f => (
        <button key={f.name} type="button" onClick={() => store.update(d => saveFood(d, { ...f, date }))}
          title={`${f.kcal} kcal per serving`}>
          + {f.name}{f.servings !== 1 && ` ×${f.servings}`}
        </button>
      ))}
    </div>
  );
}

export function FoodForm({ date, food, onDone }: { date: string; food: Food | null; onDone: () => void }) {
  const { foods } = useData();
  const form = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState(''); // empty when the suggestions are closed
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState<FoodMatch | null>(null);
  const matches = searchFoods(query, foods);

  function pick(match: FoodMatch) {
    const set = (name: string, value: string) => { (form.current!.elements.namedItem(name) as HTMLInputElement).value = value; };
    set('name', match.name);
    for (const id of NUTRIENTS) set(id, String(match[id]));
    setPicked(match);
    setQuery('');
  }

  function onKeyDown(e: KeyboardEvent) {
    if (matches.length === 0 || e.nativeEvent.isComposing) return; // composing: typing Korean, for example
    if (e.key === 'ArrowDown') setActive(i => (i + 1) % matches.length);
    else if (e.key === 'ArrowUp') setActive(i => (i + matches.length - 1) % matches.length);
    else if (e.key === 'Enter') pick(matches[Math.min(active, matches.length - 1)]);
    else if (e.key === 'Escape') setQuery('');
    else return;
    e.preventDefault();
  }

  return (
    <form ref={form} className="food-form" onSubmit={onSubmit(f => {
      store.update(d => saveFood(d, {
        date, name: String(f.get('name')), servings: Number(f.get('servings')), ...readNutrition(f),
      }, food?.id));
      onDone();
    })}>
      <div className="name">
        <label>Food
          <input name="name" required autoComplete="off" defaultValue={food?.name} placeholder="Search, such as alio olio"
            role="combobox" aria-expanded={matches.length > 0} aria-controls="food-matches"
            aria-activedescendant={matches.length > 0 ? `food-match-${active}` : undefined}
            onChange={e => {
              setQuery(e.target.value);
              setActive(0);
              setPicked(null);
            }}
            onKeyDown={onKeyDown} onBlur={() => setQuery('')} />
        </label>
        {matches.length > 0 && (
          <ul id="food-matches" className="matches" role="listbox">
            {matches.map((m, i) => (
              <li key={`${m.yours} ${m.name}`} id={`food-match-${i}`} role="option" aria-selected={i === active}
                onPointerDown={e => e.preventDefault()} onPointerMove={() => setActive(i)} onClick={() => pick(m)}>
                <span>{m.name} <small>{m.yours ? '★ yours' : m.serving}</small></span>
                <small>{m.kcal} kcal · P {m.protein} · C {m.carbs} · F {m.fat}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
      <label>Servings<input name="servings" type="number" min="0.1" step="any" required inputMode="decimal" defaultValue={food?.servings ?? 1} /></label>
      <NutritionFields values={food && perServing(food)} />
      <button className="primary">{food ? 'Save' : 'Add food'}</button>
      {food && <button type="button" onClick={onDone}>Cancel</button>}
      <p className="muted wide">
        {picked && !picked.yours ? `Estimate for ${picked.serving}; change the numbers if yours is different.` : 'Calories and macros are for one serving.'}
      </p>
    </form>
  );
}
