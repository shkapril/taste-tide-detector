import { describe, test, expect } from 'bun:test';
import { loadCityVenues } from '../src/data/cityVenues';
import { designationName } from '../src/lib/placeText';
import { venueDisplayName } from '../src/lib/venueNames';

const seoul = await loadCityVenues('Seoul');
const exemplary = seoul.filter(v => v.id.startsWith('sel-ex-'));

describe('Seoul model restaurants (모범음식점)', () => {
  test('they carry the Exemplary Restaurant tag, shown as 모범음식점 in Korean', () => {
    expect(exemplary.length).toBeGreaterThan(2000);
    expect(new Set(exemplary.map(v => v.designation))).toEqual(new Set(['Exemplary Restaurant']));
    expect(designationName('Exemplary Restaurant', 'en')).toBe('Exemplary Restaurant');
    expect(designationName('Exemplary Restaurant', 'ko')).toBe('모범음식점');
  });
  test('their menus are cuisine estimates, never presented as the venue’s own menu', () => {
    expect(exemplary.every(v => v.estimated && v.menus.length === 1 && v.menus[0].estimated)).toBe(true);
  });
  test('ids are unique across Seoul and each place links to its district’s open-data sheet', () => {
    expect(new Set(seoul.map(v => v.id)).size).toBe(seoul.length);
    expect(exemplary.every(v => /^https:\/\/data\.seoul\.go\.kr\/dataList\/OA-\d+\//.test(v.source))).toBe(true);
  });
  test('licence-register cafés and bakeries carry no award tag and only estimated menus', () => {
    const licensed = seoul.filter(v => v.id.startsWith('sel-lic-'));
    expect(licensed.length).toBeGreaterThan(15000);
    expect(licensed.every(v => !v.designation && v.estimated && v.kind === 'Café' && v.address.startsWith('서울 '))).toBe(true);
    expect(new Set(licensed.map(v => v.cuisine))).toEqual(new Set(['Café', 'Bakery', 'Dessert']));
  });
  test('English names are romanized by sound and Korean screens keep the original name', () => {
    const place = exemplary.find(v => v.localName === '통나무식당')!;
    expect(venueDisplayName(place, 'en')).toBe('Tongnamusikdang');
    expect(venueDisplayName(place, 'ko')).toBe('통나무식당');
  });
});
