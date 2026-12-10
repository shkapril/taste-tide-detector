import { tasteKeys, type TasteKey, type Venue, type VenueMenu } from '../data/venues';

export interface RecommendationPreferences {
  eatingStyle?: string | null;
  blockedIngredients?: string[];
  allergies?: string[];
}
export function readStored<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
}
const normalize = (value: string) => value.toLowerCase().trim().replace(/[\s-]+/g, '_');
const aliases: Record<string, string[]> = {
  cheese: ['cheese', 'parmesan', 'cheddar', 'mozzarella'],
  dairy: ['milk', 'butter', 'cream', 'cheese', 'yogurt'],
  soy: ['soybean', 'soy_sauce', 'miso', 'tofu'],
  soybean: ['soybean', 'soy_sauce', 'miso', 'tofu'],
  gluten: ['wheat_flour', 'bread', 'pasta', 'noodles'],
  wheat: ['wheat_flour', 'bread', 'pasta', 'noodles'],
  meat: ['chicken', 'pork', 'beef', 'lamb', 'turkey', 'duck'],
  fish: ['fish', 'anchovy', 'salmon', 'tuna'],
  shellfish: ['shrimp', 'crab', 'octopus', 'clam', 'shellfish'],
  eggs: ['egg'], peanuts: ['peanut'], seeds: ['sesame'],
};
export function menuAllowed(menu: VenueMenu, prefs: RecommendationPreferences): boolean {
  const style = prefs.eatingStyle;
  if (style === 'vegan' && menu.diet !== 'vegan') return false;
  if ((style === 'vegetarian' || style === 'pescatarian') && menu.diet === 'all-good') return false;
  const excluded = [...(prefs.blockedIngredients || []), ...(prefs.allergies || [])].map(normalize);
  return !excluded.some(value => menu.allergens.includes(value) || (aliases[value] || [value]).some(ingredient => menu.ingredients.includes(ingredient)));
}
export function matchTaste(menu: VenueMenu, scores: Partial<Record<TasteKey, number>>, completed: string[]): number | null {
  const keys = tasteKeys.filter(key => completed.includes(key) && typeof scores[key] === 'number' && Number.isFinite(scores[key]));
  if (!keys.length) return null;
  const distance = keys.reduce((total, key) => total + Math.abs(Math.min(10, Math.max(0, scores[key] ?? 0)) - menu.taste[key]), 0);
  return Math.round(100 * (1 - distance / (keys.length * 10)));
}
export function recommend(places: Venue[], prefs: RecommendationPreferences, scores: Partial<Record<TasteKey, number>>, completed: string[]) {
  return places.flatMap(venue => {
    const menus = venue.menus.filter(menu => menuAllowed(menu, prefs)).map(menu => ({ menu, match: matchTaste(menu, scores, completed) }));
    menus.sort((a, b) => (b.match ?? 0) - (a.match ?? 0));
    const best = menus[0];
    return best ? [{ venue, ...best, menus }] : [];
  }).sort((a, b) => (b.match ?? 0) - (a.match ?? 0));
}
export function toggleSaved(saved: string[], id: string) {
  return saved.includes(id) ? saved.filter(value => value !== id) : [...saved, id];
}

/** Name lookup finds a venue even when browsing filters hide it, never promoting excluded menus. */
export function searchPlaces(places: Venue[], ranked: ReturnType<typeof recommend>, filters: { city: string; kind: string; savedOnly: boolean; saved: string[]; query: string; text?: (venue: Venue) => string }) {
  const q = filters.query.trim().toLowerCase();
  const names = q ? places.filter(v => `${v.name} ${v.localName ?? ''}`.toLowerCase().includes(q)) : [];
  if (names.length) {
    const matches = new Map(ranked.map(r => [r.venue.id, r]));
    const rows = names.map(venue => matches.get(venue.id) ?? { venue, menu: null, match: null, menus: [] });
    return { nameSearch: true, rows: rows.sort((a, b) => (b.match ?? -1) - (a.match ?? -1)) };
  }
  return { nameSearch: false, rows: ranked.filter(({ venue, menus }) => venue.city === filters.city && (filters.kind === 'All' || venue.kind === filters.kind) && (!filters.savedOnly || filters.saved.includes(venue.id)) && `${venue.name} ${venue.localName ?? ''} ${venue.cuisine ?? ''} ${venue.area} ${menus.map(m => m.menu.name).join(' ')} ${filters.text?.(venue) ?? ''}`.toLowerCase().includes(q)) };
}

export const PLACES_PER_PAGE = 10;
/** Splits a ranked list into pages, clamping an out-of-range or invalid page to the nearest real one. */
export function paginate<T>(rows: T[], page: number, size = PLACES_PER_PAGE) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(pages, Math.max(1, Math.floor(page) || 1));
  return { page: current, pages, rows: rows.slice((current - 1) * size, current * size) };
}
