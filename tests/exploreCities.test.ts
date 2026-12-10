import { describe, test, expect } from 'bun:test';
import { cities, exploreCities, exploreCityFromParam, isAvailableCity, upcomingCities } from '../src/data/venues';

describe('Coming soon city selection', () => {
  test('upcoming cities are selectable but never data-backed', () => {
    expect(upcomingCities).toEqual(['Shanghai', 'New York', 'Dubai', 'Tokyo', 'Bangkok', 'Paris', 'Barcelona', 'Rome']);
    for (const city of upcomingCities) {
      expect(exploreCities.includes(city)).toBe(true);
      expect(exploreCityFromParam(city)).toBe(city);
      expect(isAvailableCity(city)).toBe(false);
    }
    expect(cities).toEqual(['Seoul', 'London', 'Singapore']);
    for (const city of cities) expect(isAvailableCity(city)).toBe(true);
  });
  test('both package tabs follow Rome and remain non-data-backed selections', () => {
    expect(exploreCities.slice(exploreCities.indexOf('Rome'))).toEqual(['Rome', 'Mega City', 'Gourmet City']);
    for (const value of ['Mega City', 'Gourmet City'] as const) {
      expect(exploreCityFromParam(value)).toBe(value);
      expect(isAvailableCity(value)).toBe(false);
    }
  });
  test('unknown or absent city still defaults to Seoul', () => {
    expect(exploreCityFromParam('unknown')).toBe('Seoul');
    expect(exploreCityFromParam(null)).toBe('Seoul');
    expect(exploreCityFromParam('Taipei')).toBe('Seoul');
  });
});