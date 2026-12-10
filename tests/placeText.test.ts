import { describe, test, expect } from 'bun:test';
import { loadAllVenues } from '../src/data/cityVenues';
import { areaName, cityName, cuisineName, designationName, ingredientName, koreanSearchText, menuName } from '../src/lib/placeText';
import { recommend, searchPlaces } from '../src/lib/recommendations';

const venues = await loadAllVenues();
// Agency abbreviations and SFA grade letters stay as they are; anything else left in Latin letters is a missing translation.
const untranslated = (values: Iterable<string>) => [...new Set(values)].filter(v => /[A-Za-z]/.test(v.replace(/\b(FSA|SFA|NEA)\b( [AB](?=등급))?/g, '')));

describe('Korean text for venue data', () => {
  test('every city, area, category, menu, badge and ingredient in the data has Korean', () => {
    expect(untranslated(venues.map(v => cityName(v.city, 'ko')))).toEqual([]);
    expect(untranslated(venues.map(v => areaName(v.area, 'ko')))).toEqual([]);
    expect(untranslated(venues.map(v => cuisineName(v.cuisine ?? v.kind, 'ko')))).toEqual([]);
    expect(untranslated(venues.flatMap(v => v.menus.map(m => menuName(m.name, 'ko'))))).toEqual([]);
    expect(untranslated(venues.flatMap(v => v.designation ? [designationName(v.designation, 'ko')] : []))).toEqual([]);
    expect(untranslated(venues.flatMap(v => v.menus.flatMap(m => [...m.ingredients, ...m.allergens].map(i => ingredientName(i, 'ko')))))).toEqual([]);
  });
  test('examples read as expected and English stays unchanged', () => {
    expect(areaName('Gangnam-gu', 'ko')).toBe('강남구');
    expect(areaName('Ang Mo Kio Ave 10', 'ko')).toBe('앙 모 키오 애비뉴 10');
    expect(cuisineName('Modern Korean', 'ko')).toBe('모던 한식');
    expect(cuisineName('Hawker centre · 83 cooked-food stalls · known for satay, BBQ stingray', 'ko')).toBe('호커 센터 · 조리 음식 점포 83곳 · 대표 메뉴: 사테, 가오리 바비큐');
    expect(menuName('Typical Korean table dishes', 'ko')).toBe('한식 백반 대표 메뉴');
    expect(menuName('Typical Korean table dishes', 'en')).toBe('Typical Korean table dishes');
    expect(areaName('Gangnam-gu', 'en')).toBe('Gangnam-gu');
  });
  test('Korean area and category words find places in the current city', () => {
    const ranked = recommend(venues, {}, {}, []);
    const find = (query: string) => searchPlaces(venues, ranked, { city: 'Seoul', kind: 'All', savedOnly: false, saved: [], query, text: koreanSearchText }).rows;
    const gangnam = find('강남구');
    expect(gangnam.length).toBeGreaterThan(0);
    expect(gangnam.every(r => r.venue.area === 'Gangnam-gu')).toBe(true);
    expect(find('모던 한식').every(r => r.venue.cuisine === 'Modern Korean')).toBe(true);
  });
});
