import { describe, test, expect } from 'bun:test';
import { loadAllVenues } from '../src/data/cityVenues';
const venues = await loadAllVenues();
import { venueDisplayName } from '../src/lib/venueNames';
import { recommend, searchPlaces } from '../src/lib/recommendations';

const expected = [
  ['sel', '고료리켄', 'Goryoriken'], ['sel-2', '낙원', 'Nagwon'],
  ['sel-3', '도림', 'Dorim'], ['sel-4', '도원', 'Dowon'],
  ['sel-5', '무궁화', 'Mugunghwa'], ['sel-6', '봉래헌', 'Bongnaeheon'],
  ['sel-7', '삼원가든', 'Samwongadeun'], ['sel-8', '수운', 'Suun'],
  ['sel-9', '아리아께', 'Ariakke'], ['sel-10', '팔선', 'Palseon'],
  ['sel-11', '홍보각', 'Hongbogak'],
];

describe('venue names in both languages', () => {
  for (const [id, original, romanized] of expected) {
    test(`${original} uses Revised Romanization and retains its Korean name`, () => {
      const venue = venues.find(v => v.id === id)!;
      expect(venueDisplayName(venue, 'en')).toBe(romanized);
      expect(venueDisplayName(venue, 'ko')).toBe(original);
    });
  }
  test('all English venue names are free of Hangul, existing Latin names stay intact', () => {
    expect(venues.filter(v => /[가-힣]/.test(venueDisplayName(v, 'en')))).toEqual([]);
    expect(venueDisplayName(venues.find(v => v.id === 'mildreds-soho')!, 'en')).toBe('Mildreds Soho');
  });
  test('original and romanized names both find the same venue across filters', () => {
    const ranked = recommend(venues, {}, {}, []);
    for (const query of ['봉래헌', 'Bongnaeheon']) {
      const result = searchPlaces(venues, ranked, { city: 'London', kind: 'Café', savedOnly: true, saved: [], query });
      expect(result.nameSearch).toBe(true);
      expect(result.rows.map(r => r.venue.id)).toEqual(['sel-6']);
    }
  });
});