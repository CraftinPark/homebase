import { parseProducts, productUrls, type FoodMatch } from '@homebase/core';

const found = new Map<string, FoodMatch[]>(); // so that the same search isn't sent twice

export async function searchProducts(query: string): Promise<FoodMatch[]> {
  const before = found.get(query);
  if (before) return before;
  let problem: unknown;
  for (const url of productUrls(query)) {
    try {
      const answer = await fetch(url, { signal: AbortSignal.timeout(12_000), referrerPolicy: 'no-referrer', credentials: 'omit' });
      if (!answer.ok) throw new Error(`Open Food Facts: ${answer.status}`);
      const products = parseProducts(await answer.json());
      found.set(query, products);
      return products;
    } catch (e) {
      problem = e;
    }
  }
  throw problem;
}
