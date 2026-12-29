import { MACROS, MEALS, saveFood, perServing, searchFoods, type Food, type FoodMatch, type Meal, type Nutrition } from '@homebase/core';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { searchProducts } from '../products';
import { updateAndEarn } from '../rewards';
import { useData } from '../store';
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

// A search for products, which starts only when asked for.
interface ProductSearch { query: string; state: 'busy' | 'done' | 'failed'; products: FoodMatch[] }

export function FoodForm({ date, food, meal, onDone }: { date: string; food: Food | null; meal?: Meal; onDone: () => void }) {
  const { foods } = useData();
  const form = useRef<HTMLFormElement>(null);
  const combo = useRef<HTMLDivElement>(null); // the name and its suggestions
  const [query, setQuery] = useState(''); // empty when the suggestions are closed
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState<FoodMatch | null>(null);
  const [search, setSearch] = useState<ProductSearch | null>(null);
  const typed = query.trim();
  const searched = search?.query === typed ? search : null; // not for what was typed before
  const own = searchFoods(query, foods, searched?.products.length ? 3 : 7);
  const matches = [...own, ...(searched?.products ?? [])];
  const canSearch = typed.length > 1 && (!searched || searched.state === 'failed');
  const count = matches.length + (canSearch ? 1 : 0); // the search itself is the last choice
  const isOpen = typed !== '' && (count > 0 || searched !== null);

  // A tap elsewhere closes the suggestions. Losing the focus doesn't, because on an iPhone the field loses it before a tap
  // on a suggestion counts, and also when the keyboard is put away to see more of them.
  useEffect(() => {
    if (!isOpen) return;
    const close = (e: PointerEvent) => { if (!combo.current?.contains(e.target as Node)) setQuery(''); };
    document.addEventListener('pointerup', close); // not sent for a finger that scrolls
    return () => document.removeEventListener('pointerup', close);
  }, [isOpen]);

  async function findProducts() {
    const set = (state: ProductSearch['state'], products: FoodMatch[] = []) =>
      setSearch(now => (state === 'busy' || now?.query === typed ? { query: typed, state, products } : now));
    set('busy');
    try {
      const products = await searchProducts(typed);
      set('done', products);
      if (products.length > 0) setActive(Math.min(3, own.length)); // the first product
    } catch (e) {
      console.warn(e);
      set('failed');
    }
  }

  function pick(match: FoodMatch) {
    const set = (name: string, value: string) => { (form.current!.elements.namedItem(name) as HTMLInputElement).value = value; };
    set('name', match.name);
    for (const id of NUTRIENTS) set(id, String(match[id]));
    setPicked(match);
    setQuery('');
  }

  function onKeyDown(e: KeyboardEvent) {
    if (!isOpen || e.nativeEvent.isComposing) return; // composing: typing Korean, for example
    if (e.key === 'ArrowDown') setActive(i => (i + 1) % Math.max(1, count));
    else if (e.key === 'ArrowUp') setActive(i => (i + count - 1) % Math.max(1, count));
    else if (e.key === 'Enter') {
      const match = matches[Math.min(active, count - 1)];
      if (match) pick(match);
      else if (canSearch) findProducts();
    }
    else if (e.key === 'Escape') setQuery('');
    else return;
    e.preventDefault();
  }

  return (
    <form ref={form} className="food-form" onSubmit={onSubmit((f, button) => {
      updateAndEarn(d => saveFood(d, {
        date, name: String(f.get('name')), servings: Number(f.get('servings')), ...readNutrition(f),
        meal: (f.get('meal') as Meal | null) ?? undefined,
      }, food?.id), button);
      onDone();
    })}>
      <div className="meals" role="radiogroup" aria-label="Meal">
        {MEALS.map(m => (
          <label key={m.id}><input type="radio" name="meal" value={m.id} defaultChecked={m.id === (food ? food.meal : meal)} />{m.label}</label>
        ))}
      </div>
      <div className="name" ref={combo}>
        <label>Food
          <input name="name" required autoComplete="off" defaultValue={food?.name} placeholder="Search a dish or a product"
            role="combobox" aria-expanded={isOpen} aria-controls="food-matches"
            aria-activedescendant={count > 0 ? `food-match-${active}` : undefined}
            onChange={e => {
              setQuery(e.target.value);
              setActive(0);
              setPicked(null);
            }}
            onKeyDown={onKeyDown} onBlur={e => { if (e.relatedTarget) setQuery(''); }} />
        </label>
        {isOpen && (
          <ul id="food-matches" className="matches" role="listbox"
            onMouseDown={e => e.preventDefault() /* the field keeps the focus */}>
            {matches.map((m, i) => (
              <li key={i} id={`food-match-${i}`} role="option" aria-selected={i === active}
                onPointerMove={() => setActive(i)} onClick={() => pick(m)}>
                <span>{m.name} <small>{m.yours ? '★ yours' : m.serving}</small></span>
                <small>{m.kcal} kcal · P {m.protein} · C {m.carbs} · F {m.fat}</small>
              </li>
            ))}
            {canSearch && (
              <li id={`food-match-${matches.length}`} role="option" aria-selected={active >= matches.length} className="find"
                onPointerMove={() => setActive(matches.length)} onClick={findProducts}>
                <span>Search products for “{typed}”</span>
                <small>{searched ? 'That didn’t work. Try again in a minute.' : 'Asks Open Food Facts, on the internet'}</small>
              </li>
            )}
            {searched?.state === 'busy' && <li className="note" role="status">Searching products…</li>}
            {searched?.state === 'done' && searched.products.length === 0 && <li className="note" role="status">No products found. Try fewer words.</li>}
          </ul>
        )}
      </div>
      <label>Servings<input name="servings" type="number" min="0.1" step="any" required inputMode="decimal" defaultValue={food?.servings ?? 1} /></label>
      <NutritionFields values={food && perServing(food)} />
      <button className="primary">{food ? 'Save' : 'Add food'}</button>
      {food && <button type="button" onClick={onDone}>Cancel</button>}
      <p className="muted wide">
        {picked?.product ? <>From <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a>, for {picked.serving}. Compare it with the package.</>
          : picked && !picked.yours ? `Estimate for ${picked.serving}; change the numbers if yours is different.` : 'Calories and macros are for one serving.'}
      </p>
    </form>
  );
}
