import { cities, type City, type Venue } from './venues';

// One module per city, so a visitor downloads only the cities they open.
const loaders: Record<City, () => Promise<{ default: Venue[] }>> = {
  Seoul: () => import('./cities/seoul'),
  London: () => import('./cities/london'),
  Singapore: () => import('./cities/singapore'),
};

export const loadCityVenues = (city: City): Promise<Venue[]> => loaders[city]().then(m => m.default);
export const loadAllVenues = (): Promise<Venue[]> => Promise.all(cities.map(loadCityVenues)).then(lists => lists.flat());

const idPrefixCity: [string, City][] = [['fsa-', 'London'], ['ldn-', 'London'], ['sg-', 'Singapore'], ['sel-', 'Seoul'], ['byg-', 'Seoul']];
/** Finds a venue from its id alone: the id prefix names the likely city, and the other cities are tried only if it is not there. */
export async function loadVenueById(id: string): Promise<Venue | null> {
  const likely = idPrefixCity.find(([prefix]) => id.startsWith(prefix))?.[1];
  const order = likely ? [likely, ...cities.filter(c => c !== likely)] : cities;
  for (const city of order) {
    const venue = (await loadCityVenues(city)).find(v => v.id === id);
    if (venue) return venue;
  }
  return null;
}
