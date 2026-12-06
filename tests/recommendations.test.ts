import { describe, test, expect } from 'bun:test';
import { venues, cityFromParam, cityQuery } from '../src/data/venues';
import { matchTaste, menuAllowed, recommend, toggleSaved } from '../src/lib/recommendations';
const plant = venues[0].menus[0];
const latte = venues[1].menus[0];
describe('real venue recommendations', () => {
  test('covers Seoul, London and Singapore', () => {
    expect([...new Set(venues.map(v => v.city))].sort()).toEqual(['London', 'Seoul', 'Singapore']);
    expect(venues.filter(v => v.kind === 'Hawker centre').length).toBeGreaterThanOrEqual(118);
    expect(venues.filter(v => v.city === 'Singapore' && v.kind !== 'Hawker centre').every(v => /^SFA Grade [AB]$/.test(v.designation ?? ''))).toBe(true);
    expect(venues.filter(v => v.city === 'Seoul').length).toBeGreaterThan(100);
    expect(venues.filter(v => v.city === 'London').length).toBeGreaterThanOrEqual(11);
    expect(new Set(venues.map(v => v.id)).size).toBe(venues.length);
  });
  test('city links round-trip and fall back to Seoul', () => {
    expect(cityFromParam('Singapore')).toBe('Singapore');
    expect(cityFromParam('Paris')).toBe('Seoul');
    expect(cityQuery('Seoul')).toBe('');
    expect(cityQuery('Singapore')).toBe('?city=Singapore');
  });
  test('partial scores only compare completed categories', () => {
    expect(matchTaste(plant, { sweet: 3, sour: 10 }, ['sweet'])).toBe(100);
    expect(matchTaste(plant, { sweet: 3, sour: 10 }, ['sweet', 'sour'])).toBe(70);
    expect(matchTaste(plant, {}, [])).toBeNull();
  });
  test('blocked peanut excludes every containing menu even when vegan', () => {
    expect(menuAllowed(plant, { eatingStyle: 'vegan', blockedIngredients: ['peanut'] })).toBe(false);
    expect(recommend(venues, { blockedIngredients: ['peanut'] }, {}, []).flatMap(v => v.menus).some(v => v.menu.ingredients.includes('peanut'))).toBe(false);
  });
  test('soy allergy excludes vegan soy dishes', () => expect(menuAllowed(plant, { eatingStyle: 'vegan', allergies: ['soy'] })).toBe(false));
  test('vegan excludes milk latte but permits plant menus', () => {
    expect(menuAllowed(latte, { eatingStyle: 'vegan' })).toBe(false);
    expect(menuAllowed(plant, { eatingStyle: 'vegan' })).toBe(true);
  });
  test('milk avoidance excludes latte', () => expect(menuAllowed(latte, { blockedIngredients: ['milk'] })).toBe(false));
  test('vegetarian and pescatarian permit plant meals, exclude meat', () => {
    for (const eatingStyle of ['vegetarian', 'pescatarian']) {
      expect(menuAllowed(plant, { eatingStyle })).toBe(true);
      expect(menuAllowed(venues[3].menus[0], { eatingStyle })).toBe(false);
    }
  });
  test('fish allergy hides seafood cuisine estimates', () => {
    const seafood = venues.find(v => v.estimated && v.menus[0].ingredients.includes('fish'))!;
    expect(menuAllowed(seafood.menus[0], { allergies: ['fish'] })).toBe(false);
    expect(recommend(venues, { allergies: ['fish'] }, {}, []).some(r => r.menus.some(m => m.menu.ingredients.includes('fish')))).toBe(false);
  });
  test('likes toggle without duplicates', () => {
    expect(toggleSaved([], 'plant-itaewon')).toEqual(['plant-itaewon']);
    expect(toggleSaved(['plant-itaewon'], 'plant-itaewon')).toEqual([]);
  });
});
