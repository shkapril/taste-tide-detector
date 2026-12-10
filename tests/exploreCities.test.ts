import { describe, test, expect } from 'bun:test';
import { cities, exploreCities, exploreCityFromParam, isAvailableCity, upcomingCities } from '../src/data/venues';

describe('Coming soon city selection', () => {
  test('the five requested cities are selectable but never data-backed', () => {
    expect(upcomingCities).toEqual(['Tokyo', 'Bangkok', 'Paris', 'Barcelona', 'Rome']);
    for (const city of upcomingCities) {
      expect(exploreCities.includes(city)).toBe(true);
      expect(exploreCityFromParam(city)).toBe(city);
      expect(isAvailableCity(city)).toBe(false);
    }
    expect(cities).toEqual(['Seoul', 'London', 'Singapore']);
    for (const city of cities) expect(isAvailableCity(city)).toBe(true);
  });
  test('unknown or absent city still defaults to Seoul', () => {
    expect(exploreCityFromParam('unknown')).toBe('Seoul');
    expect(exploreCityFromParam(null)).toBe('Seoul');
    expect(exploreCityFromParam('Taipei')).toBe('Seoul');
  });
});