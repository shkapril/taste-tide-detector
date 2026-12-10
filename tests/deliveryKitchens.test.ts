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
    expect(london.some(v => isDeliveryKitchen(v.name, v.address))).toBe(false);
    expect(searchPlaces(all, recommend(all, {}, {}, []), {city: 'London', kind: 'All', savedOnly: true, saved: ['fsa-1359984'], query: 'Burhany'}).rows).toEqual([]);
  });
  test('addresses inside confirmed delivery-only facilities are excluded, neighbours are not', async () => {
    for (const [name, address] of [
      ['Dishoom', 'Unit 13, 33 Acton Park Estate, The Vale, Acton, W3 7QE'],
      ['Five Guys', 'Units, 3-4 Dulwich Business Centre, Malham Road, London, SE23 1AG'],
      ['Wingstop', 'Unit 1 & 15 Foodstars JML East Side, 5 Regis Road, London, NW5 3EW'],
      ['Spice Sisters', 'Cloud iX Kitchen, 4 Eskdale Road, Uxbridge, UB8 2RT'],
      ['Sarnie Social', 'Sarnie Social, Unit 4 Roman Way Industrial Estate, 149 Roman Way, London, N7 8XH'],
      ['Deliveroo Hop LTD', 'UNITS 5-7 YORKTON STREET HOXTON, Hackney, London, E2 8NH'],
    ]) expect(isDeliveryKitchen(name, address)).toBe(true);
    for (const [name, address] of [
      ['Smokey Buns', 'Smokey Buns, Unit 5 Roman Way Industrial Estate, 149 Roman Way, London, N7 8XH'],
      ['The Greenock Cafe', 'Unit 1A, 12 Greenock Road, Acton, W3 8DU'],
      ['NEXT GEN BOBA', 'Unit 4 Kentish Town Industrial Estate, Regis Road, London, NW5 3EW'],
      ['Three uncles', '145, Ormside Street, London, SE15 1TF'],
      ['Chachas Dhaba', '64 - 68 Stewarts Road, London, Wandsworth, SW8 4DE'],
      ['Dishoom', '5 Stable Street, London N1C 4AB'],
      ['Kricket Delivery', '369 HELMSLEY PLACE, Hackney, London, E8 3SB'],
    ]) expect(isDeliveryKitchen(name, address)).toBe(false);
    const london = await loadCityVenues('London');
    expect(await loadVenueById('fsa-1422175')).toBeNull();
    expect(london.some(v => v.id === 'fsa-1788542')).toBe(true);
    expect(london.some(v => v.id === 'dishoom-kings-cross' || v.name === "Dishoom King's Cross")).toBe(true);
  });
});
