import { test, expect } from 'bun:test';
import { quizDataMap } from '../src/data/quizData';
import { shouldFilterByDiet, shouldFilterItem } from '../src/data/allergens';
import { foodContainsBlockedIngredient, getFoodIngredients } from '../src/data/foodIngredients';

test('approved sour and bitter pairs keep their requested categories and partners', () => {
  for (const [category, a, b] of [
    ['sour', 'Sauerkraut', 'Steamed Cabbage'],
    ['sour', 'Mango Salsa', 'Cucumber Salsa'],
    ['bitter', 'Cold Brew', 'Black Coffee'],
    ['bitter', 'Dandelion Greens Salad', 'Bean Sprouts'],
  ] as const) {
    const item = quizDataMap[category].find(i => i.optionA.name === a);
    expect(item?.optionB.name).toBe(b);
    expect(shouldFilterByDiet(item!.dietary, a, b, ['vegan'])).toBe(false);
    expect(getFoodIngredients(a).length).toBeGreaterThan(0);
    expect(getFoodIngredients(b).length).toBeGreaterThan(0);
  }
});

test('new comparisons respect relevant ingredient and allergy exclusions', () => {
  expect(foodContainsBlockedIngredient('Cold Brew', ['coffee'])).toBe(true);
  expect(foodContainsBlockedIngredient('Sauerkraut', ['cabbage'])).toBe(true);
  expect(foodContainsBlockedIngredient('Mango Salsa', ['mango'])).toBe(true);
  expect(foodContainsBlockedIngredient('Cucumber Salsa', ['cucumber'])).toBe(true);
  expect(foodContainsBlockedIngredient('Dandelion Greens Salad', ['lemon'])).toBe(true);
  expect(shouldFilterItem('Dandelion Greens Salad', 'Bean Sprouts', ['soy'])).toBe(true);
  expect(shouldFilterItem('Cold Brew', 'Black Coffee', ['soy'])).toBe(false);
});