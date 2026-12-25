import type { Nutrition } from './data';
import type { FoodMatch } from './foodSearch';

// Products from Open Food Facts, a free database that anyone can edit. Its rules: at most 10 searches a minute, and none
// while typing, so an app must search only when asked to.
const FIELDS = 'code,product_name,brands,serving_size,serving_quantity,nutriments';

// The full search first, and then a second one for when the first is overloaded, which it often is.
export const productUrls = (query: string) => [
  `https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=20&fields=${FIELDS}&search_terms=${encodeURIComponent(query)}`,
  `https://search.openfoodfacts.org/search?page_size=20&fields=${FIELDS}&q=${encodeURIComponent(query)}`,
];

const tidy = (text: unknown) => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '');
const number = (value: unknown) => (value === undefined || value === null || value === '' ? NaN : Number(value));
const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// The first brand, also from a tag such as xx:dr-oetker.
function brandOf(brands: unknown) {
  const brand = tidy(Array.isArray(brands) ? brands[0] : tidy(brands).split(',')[0]);
  return brand.includes(':') ? brand.slice(brand.indexOf(':') + 1).replaceAll('-', ' ').replace(/(^| )\p{L}/gu, c => c.toUpperCase()) : brand;
}

function readProduct(p: Record<string, unknown>): FoodMatch | null {
  const n = (p.nutriments ?? {}) as Record<string, unknown>;
  const title = tidy(p.product_name), brand = brandOf(p.brands);
  const per100: Nutrition = {
    kcal: number(n['energy-kcal_100g'] ?? number(n.energy_100g) / 4.184),
    protein: number(n.proteins_100g), carbs: number(n.carbohydrates_100g), fat: number(n.fat_100g),
  };
  const { kcal, protein, carbs, fat } = per100;
  // Some entries have the numbers of a whole package as those of 100 g. No food has more energy than pure fat.
  if (!title || ![kcal, protein, carbs, fat].every(v => v >= 0) || kcal > 900 || protein + carbs + fat > 105) return null;
  const size = tidy(p.serving_size);
  const grams = number(p.serving_quantity) || Number(/([\d.]+)\s*(?:g|ml)\b/i.exec(size)?.[1]) || 0;
  const by = (grams > 0 ? grams : 100) / 100;
  const round = (value: number) => Math.round(value * by * 10) / 10;
  return {
    name: brand && !plain(title).includes(plain(brand)) ? `${brand} ${title}` : title,
    serving: grams > 0 ? (/[a-z]/i.test(size) ? size : `${grams} g`) : '100 g',
    yours: false, product: true, kcal: Math.round(kcal * by), protein: round(protein), carbs: round(carbs), fat: round(fat),
  };
}

// From the answer of either search. Throws if it is something else.
export function parseProducts(answer: unknown, limit = 8): FoodMatch[] {
  const { products, hits } = (answer ?? {}) as { products?: unknown; hits?: unknown };
  const list = products ?? hits;
  if (!Array.isArray(list)) throw new Error('Not an answer of Open Food Facts');
  const seen = new Set<string>();
  return list.map(readProduct).filter((m): m is FoodMatch => {
    const key = m && `${plain(m.name)} ${m.kcal}`;
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, limit);
}
