import { describe, expect, it } from 'vitest';
import { ALL_FOOD_ART, HEART, PENGUIN, foodLook } from './index';

describe('pantry', () => {
  it('has whole pictures, with a color for every letter', () => {
    for (const { rows, colors } of [...Object.values(ALL_FOOD_ART), HEART, ...PENGUIN]) {
      expect(new Set(rows.map(r => r.length)).size, rows.join('\n')).toBe(1);
      for (const letter of rows.join('').replaceAll('.', '')) expect(colors).toHaveProperty(letter);
    }
  });
  it('picks a picture by name, in Korean too', () => {
    const looks = {
      Bibimbap: 'bowl', Oatmeal: 'rice', 'Chicken noodle soup': 'noodles', 'Tuna sandwich': 'sandwich', 'Tuna can in water': 'fish', 'Kimchi fried rice': 'rice',
      'Caesar salad with chicken': 'salad', 'Cheeseburger': 'burger', 'Almond milk, unsweetened': 'glass', 'Hot chocolate': 'mug', 'Chocolate cake': 'cake',
      'Apple pie': 'cake', "Shepherd's pie": 'plate', 'Greek yogurt': 'cup', Banana: 'banana', 'my own thing': 'plate', '김치찌개': 'soup', '치킨': 'chicken',
    };
    for (const [name, look] of Object.entries(looks)) expect(foodLook(name), name).toBe(look);
  });
});
