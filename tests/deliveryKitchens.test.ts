import { describe, test, expect } from 'bun:test';
import { isDeliveryKitchen } from '../src/data/deliveryKitchens';
import { loadCityVenues, loadAllVenues, loadVenueById } from '../src/data/cityVenues';
import { recommend, searchPlaces } from '../src/lib/recommendations';

describe('exclude delivery-only kitchens, not ordinary restaurants', () => {
  test('explicit kitchen labels and Deliveroo Editions are excluded', () => {
    for (const name of ['BDK (Burhany Dark Kitchens) / Poke Court', 'Avane Cloud Kitchen (Unit 29)', 'Wagamama Delivery Kitchen', 'Sakura - Dark Kitchen- Hungry Burger', 'Ghosts kitchen', 'Ghost Kitchen', 'Virtual Kitchen', 'Deliveroo Editions']) {
      expect(isDeliveryKitchen(name)).toBe(true);
    }
  });
  test('long names, delivery brands and ambiguous words alone are not evidence', () => {
    for (const name of ['Enso Lounge,Enso,Fire Ass Thai,Thai Thai Thai,Thai Ai Al,PadThaiGuy', 'Las Iguanas O2 (Blazing Bird & Bang Bang Burrito - delivery brands)', 'Darkhorse Restaurant & Bar', 'Cloudy Cafe', 'Ghost Burgers', 'Pizza Hut Delivery']) {
      expect(isDeliveryKitchen(name)).toBe(false);
    }
  });
  test('excluded kitchens cannot appear in browsing, search, saved results or direct details', async () => {
    const london = await loadCityVenues('London');
    const all = await loadAllVenues();
    for (const id of ['fsa-1359984', 'fsa-1560820', 'fsa-1600641', 'fsa-1904415', 'fsa-1810238', 'fsa-1862276']) {
      expect(london.some(v => v.id === id)).toBe(false);
      expect(all.some(v => v.id === id)).toBe(false);
      expect(await loadVenueById(id)).toBeNull();
    }
    expect(london.some(v => v.id === 'fsa-77688')).toBe(true);
    expect(london.some(v => v.id === 'mildreds-soho')).toBe(true);
    expect(searchPlaces(all, recommend(all, {}, {}, []), {city: 'London', kind: 'All', savedOnly: true, saved: ['fsa-1359984'], query: 'Burhany'}).rows).toEqual([]);
  });
});