import { describe, test, expect } from 'bun:test';
import { menuVenues, cities, cityFromParam, cityQuery } from '../src/data/venues';
import { loadAllVenues, loadCityVenues, loadVenueById } from '../src/data/cityVenues';
const venues = await loadAllVenues();
import { matchTaste, menuAllowed, paginate, recommend, searchPlaces, toggleSaved } from '../src/lib/recommendations';
const plant = menuVenues[0].menus[0];
const latte = menuVenues[1].menus[0];
describe('real venue recommendations', () => {
  test('each city loads only its own places and a venue is found from its id alone', async () => {
    for (const city of cities) {
      const list = await loadCityVenues(city);
      expect(list.length).toBeGreaterThan(100);
      expect(list.every(v => v.city === city)).toBe(true);
    }
    expect(menuVenues.every(v => venues.some(x => x.id === v.id))).toBe(true);
    for (const v of [venues.find(x => x.id === 'mildreds-soho')!, venues.find(x => x.id.startsWith('fsa-'))!, venues.find(x => x.id.startsWith('sg-'))!, venues.find(x => x.id.startsWith('sel-'))!]) {
      expect(await loadVenueById(v.id)).toBe(v);
    }
    expect(await loadVenueById('no-such-place')).toBeNull();
  });
  test('London covers all 33 boroughs with FSA hygiene 3+ listings only and unique ids', () => {
    const london = venues.filter(v => v.city === 'London');
    const fsa = london.filter(v => v.id.startsWith('fsa-'));
    expect(fsa.length).toBeGreaterThan(25000);
    expect(new Set(fsa.map(v => v.area)).size).toBeGreaterThanOrEqual(33);
    expect(fsa.every(v => /^FSA hygiene (5|4|3 · good (hygienic food handling|cleanliness))$/.test(v.designation ?? ''))).toBe(true);
    expect(fsa.every(v => v.estimated && v.menus.length === 1 && v.menus[0].estimated)).toBe(true);
    expect(new Set(venues.map(v => v.id)).size).toBe(venues.length);
  });
  test('places are shown ten per page and later ones need the next page', () => {
    const rows = Array.from({ length: 23 }, (_, i) => i);
    expect(paginate(rows, 1)).toEqual({ page: 1, pages: 3, rows: rows.slice(0, 10) });
    expect(paginate(rows, 3).rows).toEqual([20, 21, 22]);
    expect(paginate(rows, 99).page).toBe(3);
    expect(paginate(rows, NaN).page).toBe(1);
    expect(paginate([], 2)).toEqual({ page: 1, pages: 1, rows: [] });
  });
  test('venue name search bypasses city, type and saved filters', () => {
    const ranked = recommend(venues, {}, {}, []);
    const result = searchPlaces(venues, ranked, { city: 'London', kind: 'Café', savedOnly: true, saved: [], query: '  PLANT Itaewon  ' });
    expect(result.nameSearch).toBe(true);
    expect(result.rows.some(r => r.venue.id === 'plant-itaewon')).toBe(true);
  });
  test('name search shows an excluded venue without recommending its avoided dishes', () => {
    const ranked = recommend(venues, { blockedIngredients: ['peanut', 'gluten'] }, {}, []);
    const result = searchPlaces(venues, ranked, { city: 'London', kind: 'Café', savedOnly: true, saved: [], query: 'PLANT Itaewon' });
    const plantResult = result.rows.find(r => r.venue.id === 'plant-itaewon');
    expect(plantResult).toBeDefined();
    expect(plantResult?.menu).toBeNull();
    expect(plantResult?.match).toBeNull();
    expect(plantResult?.menus).toEqual([]);
  });
  test('empty search continues to respect browsing filters', () => {
    const result = searchPlaces(venues, recommend(venues, {}, {}, []), { city: 'London', kind: 'Café', savedOnly: true, saved: [], query: '' });
    expect(result.nameSearch).toBe(false);
    expect(result.rows).toEqual([]);
  });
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
      expect(menuAllowed(menuVenues[3].menus[0], { eatingStyle })).toBe(false);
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
