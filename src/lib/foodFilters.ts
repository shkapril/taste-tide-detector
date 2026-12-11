import type { City, Venue } from '../data/venues';
import { brandOf, cityCountry, type Country } from './brands';

/**
 * Explore's food-type and price filters. Both are editorial groupings of the cuisine line a venue already carries:
 * no dataset here has real prices, so a price level is an estimate from the food type, never a venue's actual prices.
 */
export interface FoodGroup { id: string; en: string; ko: string; cuisines: string[] }
export const foodGroups: FoodGroup[] = [
  { id: 'korean', en: 'Korean', ko: '한식', cuisines: ['Korean', 'Korean table', 'Korean soup', 'Korean grill', 'Korean duck', 'Korean noodles & dumplings', 'Spicy Korean seafood stew', 'Korean Beef Ribs', 'Korean Beef BBQ', "Korean Table d'hôte", 'Modern Korean', 'New Korean', 'Hanwoo Omakase', 'Jokbal & bossam', 'Korean street food', 'Shabu-shabu', 'Korean chicken', 'Grilled eel & fish'] },
  { id: 'japanese', en: 'Japanese', ko: '일식', cuisines: ['Japanese', 'Japanese noodles', 'Japanese seafood', 'Japanese Kaiseki', 'Modern Japanese', 'Sushi', 'Pork cutlet'] },
  { id: 'chinese', en: 'Chinese', ko: '중식', cuisines: ['Chinese', 'Beijing Chinese', 'Cantonese & dim sum', 'Xiao long bao', 'Taiwanese dumplings', 'Dim sum', 'Dim sum & dumplings'] },
  { id: 'southeast-asian', en: 'Southeast Asian', ko: '동남아 요리', cuisines: ['Thai', 'Vietnamese', 'Malay & Indonesian', 'Peranakan', 'Laksa', 'Bak kut teh', 'Hainanese chicken rice', 'Chilli crab & seafood', 'Hawker classics'] },
  { id: 'indian', en: 'Indian', ko: '인도 요리', cuisines: ['Indian'] },
  { id: 'italian', en: 'Italian & pizza', ko: '이탈리안·피자', cuisines: ['Italian', 'Italian (Venetian)', 'Pizza', 'Neapolitan Pizza'] },
  { id: 'european', en: 'European', ko: '유럽 요리', cuisines: ['French', 'Modern European', 'Spanish tapas', 'Greek', 'Contemporary', 'Innovative Cuisine', 'Western'] },
  { id: 'middle-eastern', en: 'Middle Eastern & Turkish', ko: '중동·터키 요리', cuisines: ['Middle Eastern', 'Turkish', 'Turkish grill'] },
  { id: 'latin-caribbean', en: 'Mexican & Caribbean', ko: '멕시코·카리브 요리', cuisines: ['Mexican', 'Caribbean'] },
  { id: 'african', en: 'African', ko: '아프리카 요리', cuisines: ['West African', 'Ethiopian'] },
  { id: 'fast-food', en: 'Burgers, chicken & takeaway', ko: '버거·치킨·테이크아웃', cuisines: ['Burgers & grill', 'Burger & grill', 'Fried & grilled chicken', 'Fish & chips', 'Sandwiches & salads', 'Takeaway'] },
  { id: 'pub', en: 'Pubs, bars & hof', ko: '펍·바·호프', cuisines: ['Pub & bar', 'British pub'] },
  { id: 'cafe', en: 'Cafés & bakeries', ko: '카페·빵집', cuisines: ['Café', 'Coffee house', 'Bakery', 'Tea salon', 'Kaya toast & kopi'] },
  { id: 'dessert', en: 'Desserts', ko: '디저트', cuisines: ['Dessert & patisserie', 'Dessert', 'Chocolate shop', 'Chocolate', 'Kueh & cakes'] },
  { id: 'plant-based', en: 'Plant-based', ko: '채식·비건', cuisines: ['Plant-based', 'Vegetarian'] },
];
/** Cuisine lines that say nothing about the food, so they sit under no food type. */
export const unsortedCuisines = ['Restaurant', 'Mixed menu', 'Buffet'];

const groupByCuisine = new Map(foodGroups.flatMap(g => g.cuisines.map(c => [c, g.id] as const)));
/** The first part of the cuisine line names the food; hawker centres add stall counts after it. */
const cuisineKey = (venue: Venue) => (venue.cuisine ?? venue.kind).split(' · ')[0];

export function foodGroupOf(venue: Venue): string | null {
  if (venue.kind === 'Hawker centre') return 'southeast-asian';
  return groupByCuisine.get(cuisineKey(venue)) ?? null;
}
export const foodGroupFromParam = (value: string | null) => foodGroups.some(g => g.id === value) ? value : null;
/** Only the food types a city actually has, in the fixed list order. */
export function foodGroupsIn(venues: Venue[]): FoodGroup[] {
  const present = new Set(venues.map(foodGroupOf));
  return foodGroups.filter(g => present.has(g.id));
}

export type PriceLevel = 1 | 2 | 3 | 4;
export const priceLevels: PriceLevel[] = [1, 2, 3, 4];
/** A new city needs only its country here; the sign is the one used on menus in that country. */
export const currencySymbol: Record<Country, string> = { UK: '£', SG: '$', KR: '₩' };
/** Upper bound per person of levels 1–3; level 4 is anything above. */
const priceBounds: Record<Country, [number, number, number]> = { UK: [15, 35, 70], SG: [15, 40, 90], KR: [15000, 40000, 100000] };

export const priceLabel = (level: PriceLevel, city: City) => currencySymbol[cityCountry[city]].repeat(level);
export function priceRange(level: PriceLevel, city: City): string {
  const country = cityCountry[city];
  const sign = currencySymbol[country];
  const amount = (n: number) => `${sign}${n.toLocaleString('en-US')}`;
  const [a, b, c] = priceBounds[country];
  return level === 1 ? `< ${amount(a)}` : level === 2 ? `${amount(a)}–${amount(b)}` : level === 3 ? `${amount(b)}–${amount(c)}` : `${amount(c)}+`;
}
export const priceLevelsFromParam = (value: string | null): PriceLevel[] =>
  priceLevels.filter(level => (value ?? '').split(',').includes(String(level)));

const cheap = new Set(['Korean street food', 'Café', 'Coffee house', 'Bakery', 'Kaya toast & kopi', 'Takeaway', 'Fried & grilled chicken', 'Sandwiches & salads', 'Fish & chips', 'Dessert', 'Dessert & patisserie', 'Kueh & cakes', 'Korean soup', 'Korean noodles & dumplings', 'Korean table', 'Pork cutlet', 'Hainanese chicken rice', 'Laksa', 'Hawker classics']);
const upscale = new Set(['French', 'Modern European', 'Italian (Venetian)', 'Spanish tapas', 'Contemporary', 'Sushi', 'Japanese seafood', 'Korean Beef Ribs', 'Korean Beef BBQ', "Korean Table d'hôte", 'Modern Korean', 'New Korean', 'Beijing Chinese', 'Chilli crab & seafood']);
const fine = new Set(['Japanese Kaiseki', 'Modern Japanese', 'Hanwoo Omakase', 'Innovative Cuisine']);
/** Chains whose prices differ from what their food type suggests. */
const brandPrice: Record<string, PriceLevel> = {
  "McDonald's": 1, 'Burger King': 1, 'Taco Bell': 1, Leon: 1, itsu: 1, Wasabi: 1, Tortilla: 1, Chopstix: 1,
  Hawksmoor: 4, 'The Ivy': 3, Blacklock: 3, Kricket: 3, Haidilao: 3,
};

/** Estimated price level: a known chain first, then a fine-dining award, then the food type. */
export function priceLevel(venue: Venue): PriceLevel {
  const brand = brandOf(venue);
  if (brand && brandPrice[brand.name]) return brandPrice[brand.name];
  if (venue.kind === 'Hawker centre') return 1;
  if (venue.designation === 'Blue Ribbon 3') return 4;
  const cuisine = cuisineKey(venue);
  return fine.has(cuisine) ? 4 : upscale.has(cuisine) ? 3 : cheap.has(cuisine) ? 1 : 2;
}
