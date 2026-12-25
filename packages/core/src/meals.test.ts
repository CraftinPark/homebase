import { describe, expect, it } from 'vitest';
import { MEALS, emptyData, mealAt, parseBackup, saveFood, usualFoods } from './index';

const soup = { date: '2026-12-25', name: 'Soup', kcal: 200, protein: 1, carbs: 2, fat: 3 };

describe('meals', () => {
  it('keeps the meal of a food, and lets it change', () => {
    let d = saveFood(emptyData(), { ...soup, meal: 'lunch' });
    expect(d.foods[0].meal).toBe('lunch');
    expect(usualFoods(d.foods)[0].meal).toBe('lunch');
    d = saveFood(d, { ...soup, meal: 'dinner' }, d.foods[0].id);
    expect(d.foods.map(f => f.meal)).toEqual(['dinner']);
    expect(parseBackup(JSON.stringify(d)).foods).toEqual(d.foods);
  });
  it('keeps foods without a meal as they are', () => {
    expect(saveFood(emptyData(), soup).foods[0]).not.toHaveProperty('meal');
  });
  it('knows a meal for every hour', () => {
    expect([8, 12, 16, 19, 23, 2].map(mealAt)).toEqual(['breakfast', 'lunch', 'snack', 'dinner', 'snack', 'snack']);
    expect(new Set(Array.from({ length: 24 }, (_, h) => mealAt(h))).size).toBe(MEALS.length);
  });
});
