import { describe, test, expect } from 'bun:test';
import type { Venue } from '../src/data/venues';
import { loadAllVenues, loadCityVenues } from '../src/data/cityVenues';
import { foodGroupOf, foodGroupsIn, priceLabel, priceLevel, priceLevelsFromParam, unsortedCuisines } from '../src/lib/foodFilters';

const place = (over: Partial<Venue>): Venue => ({ id: 'x', name: 'Test Place', city: 'London', area: '', kind: 'Restaurant', address: '', source: '', checkedAt: '', menus: [], ...over });

describe('price filter', () => {
  test('price signs use the currency of the city’s country', () => {
    expect(priceLabel(1, 'London')).toBe('£');
    expect(priceLabel(4, 'London')).toBe('££££');
    expect(priceLabel(3, 'Seoul')).toBe('₩₩₩');
    expect(priceLabel(2, 'Singapore')).toBe('$$');
  });
  test('there are four price levels, estimated from chain, award and food type', () => {
    expect(priceLevel(place({ cuisine: 'Fish & chips' }))).toBe(1);
    expect(priceLevel(place({ cuisine: 'Indian' }))).toBe(2);
    expect(priceLevel(place({ cuisine: 'French' }))).toBe(3);
    expect(priceLevel(place({ city: 'Seoul', cuisine: 'Korean soup', designation: 'Blue Ribbon 3' }))).toBe(4);
    expect(priceLevel(place({ city: 'Singapore', kind: 'Hawker centre', cuisine: 'Hawker centre · 83 cooked-food stalls' }))).toBe(1);
    expect(priceLevel(place({ name: 'Hawksmoor Borough', cuisine: 'Burgers & grill' }))).toBe(4);
  });
  test('the price URL value keeps only real levels', () => {
    expect(priceLevelsFromParam('2,4')).toEqual([2, 4]);
    expect(priceLevelsFromParam('9,abc')).toEqual([]);
    expect(priceLevelsFromParam(null)).toEqual([]);
  });
});

describe('food type filter', () => {
  test('PLANT Itaewon appears under plant-based and activates the Seoul food filter', async () => {
    const venues = await loadCityVenues('Seoul');
    const plant = venues.find(v => v.id === 'plant-itaewon')!;
    expect(plant.cuisine).toBe('Plant-based');
    expect(foodGroupOf(plant)).toBe('plant-based');
    expect(foodGroupsIn(venues).map(g => g.id)).toContain('plant-based');
  });
  test('Myeongdong Kyoja appears under Korean food', async () => {
    const venues = await loadCityVenues('Seoul');
    const kyoja = venues.find(v => v.id === 'myeongdong-kyoja')!;
    expect(kyoja.cuisine).toBe('Korean');
    expect(foodGroupOf(kyoja)).toBe('korean');
  });
  test('cafés and bakeries share one food filter in every city', () => {
    for (const city of ['London', 'Seoul', 'Singapore'] as const) {
      const venues = [place({ city, cuisine: 'Café' }), place({ city, cuisine: 'Bakery' })];
      expect(venues.map(foodGroupOf)).toEqual(['cafe', 'cafe']);
      expect(foodGroupsIn(venues).map(g => g.id)).toEqual(['cafe']);
    }
  });
  test('every cuisine in the data belongs to a food type, apart from lines that name no food', async () => {
    const venues = await loadAllVenues();
    const unsorted = new Set(venues.filter(v => foodGroupOf(v) === null).map(v => v.cuisine ?? v.kind));
    expect([...unsorted].filter(c => !unsortedCuisines.includes(c))).toEqual([]);
  });
  test('a city offers only the food types it has', () => {
    const groups = foodGroupsIn([place({ cuisine: 'Thai' }), place({ kind: 'Café', cuisine: undefined }), place({ cuisine: 'Restaurant' })]);
    expect(groups.map(g => g.id)).toEqual(['southeast-asian', 'cafe']);
  });
});
