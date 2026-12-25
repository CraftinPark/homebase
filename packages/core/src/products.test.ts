import { describe, expect, it } from 'vitest';
import { parseProducts, productUrls } from './index';

const per100 = { 'energy-kcal_100g': 223.08, proteins_100g: 7.18, carbohydrates_100g: 24.1, fat_100g: 10.77 };
const pizza = { product_name: 'Thin Crust Pizza  spinach', brands: 'Dr. Oetker', serving_size: '1 pizza (390 g)', serving_quantity: 390, nutriments: per100 };

describe('products', () => {
  it('asks for what was typed', () => {
    for (const url of productUrls('m&m 신라면')) expect(decodeURIComponent(url.slice(url.lastIndexOf('=') + 1))).toBe('m&m 신라면');
  });
  it('gives the numbers of one serving, with the brand in the name', () => {
    expect(parseProducts({ products: [pizza] })).toEqual([{
      name: 'Dr. Oetker Thin Crust Pizza spinach', serving: '1 pizza (390 g)', yours: false, product: true, kcal: 870, protein: 28, carbs: 94, fat: 42,
    }]);
  });
  it('reads the other search, whose brands are tags and which has no amount', () => {
    const hit = { ...pizza, brands: ['xx:dr-oetker'], serving_quantity: undefined };
    expect(parseProducts({ hits: [hit] })[0]).toMatchObject({ name: 'Dr Oetker Thin Crust Pizza spinach', kcal: 870 });
    expect(parseProducts({ hits: [{ ...hit, product_name: 'Dr. Oetker Pizza' }] })[0].name).toBe('Dr. Oetker Pizza');
  });
  it('uses 100 g without a serving, and kilojoules without calories', () => {
    const { 'energy-kcal_100g': _, ...rest } = per100;
    expect(parseProducts({ products: [{ product_name: 'Chips', nutriments: { ...rest, energy_100g: 2092 } }] })[0]).toMatchObject({ serving: '100 g', kcal: 500 });
  });
  it('leaves out what is impossible, incomplete or there twice', () => {
    const wrong = { ...pizza, nutriments: { 'energy-kcal_100g': 900, proteins_100g: 28, carbohydrates_100g: 97, fat_100g: 42 } };
    expect(parseProducts({ products: [wrong, { ...pizza, nutriments: {} }, { nutriments: per100 }, pizza, { ...pizza }] })).toHaveLength(1);
    for (const bad of [null, {}, { products: 1 }]) expect(() => parseProducts(bad)).toThrow();
  });
});
