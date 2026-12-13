export const tasteKeys = ['sweet', 'sour', 'rich', 'bitter', 'salty', 'spicy', 'umami'] as const;
export type TasteKey = typeof tasteKeys[number];
export type City = 'Seoul' | 'London' | 'Singapore';
export const cities: City[] = ['Seoul', 'London', 'Singapore'];
export const upcomingCities = ['Shanghai', 'New York', 'Dubai', 'Tokyo', 'Bangkok', 'Paris', 'Barcelona', 'Rome'] as const;
export const cityPackages = {
  'Mega City': {
    en: 'Taipei, Osaka, Bali, Madrid, Istanbul, Los Angeles, Mexico City, Cancun',
    ko: '타이베이, 오사카, 발리, 마드리드, 이스탄불, 로스앤젤레스, 멕시코시티, 칸쿤',
  },
  'Gourmet City': {
    en: 'San Sebastián, Bologna, Naples, Florence, Lyon, Bordeaux, Copenhagen, Porto, Lima, New Orleans, Kyoto, Osaka, Hanoi, Chiang Mai, Taipei, Hong Kong, Chengdu, Penang, Jeonju, Busan, Lisbon',
    ko: '산세바스티안, 볼로냐, 나폴리, 피렌체, 리옹, 보르도, 코펜하겐, 포르투, 리마, 뉴올리언스, 교토, 오사카, 하노이, 치앙마이, 타이베이, 홍콩, 청두, 페낭, 전주, 부산, 리스본',
  },
} as const;
export type ExploreCity = City | typeof upcomingCities[number] | keyof typeof cityPackages;
export const exploreCities: ExploreCity[] = [...cities, ...upcomingCities, 'Mega City', 'Gourmet City'];
export const primaryExploreCities: ExploreCity[] = ['Seoul', 'London', 'Singapore', 'New York', 'Paris', 'Dubai'];
export const additionalExploreCities = exploreCities.filter(city => !primaryExploreCities.includes(city));
export const isAvailableCity = (city: ExploreCity): city is City => cities.includes(city as City);
export const exploreCityFromParam = (value: string | null): ExploreCity => exploreCities.includes(value as ExploreCity) ? value as ExploreCity : defaultCity;
export const defaultCity: City = 'Seoul';
export const cityFromParam = (value: string | null): City => cities.includes(value as City) ? value as City : defaultCity;
export const cityQuery = (city: City) => city === defaultCity ? '' : `?city=${city}`;
export interface VenueMenu {
  name: string;
  taste: Record<TasteKey, number>;
  ingredients: string[];
  allergens: string[];
  diet: 'vegan' | 'vegetarian' | 'all-good';
  /** Cuisine-level estimate rather than a dish from the venue's own menu. */
  estimated?: boolean;
}
export interface Venue {
  id: string;
  name: string;
  city: City;
  area: string;
  kind: 'Restaurant' | 'Café' | 'Hawker centre';
  address: string;
  source: string;
  checkedAt: string;
  menus: VenueMenu[];
  localName?: string;
  cuisine?: string;
  designation?: string;
  /** True when no real menu was digitised; matching uses a cuisine-typical profile. */
  estimated?: boolean;
}
const taste = (sweet: number, sour: number, rich: number, bitter: number, salty: number, spicy: number, umami: number) => ({ sweet, sour, rich, bitter, salty, spicy, umami });
// Venue/menu names come from the linked sources. Taste and ingredient profiles are
// editorial estimates, not measured scores or restaurant-certified allergen lists.
// Only these hand-checked menus live here; each city's full list is a separate module under ./cities, loaded on demand by ./cityVenues.
export const menuVenues: Venue[] = [
  {
    id: 'plant-itaewon', name: 'PLANT Itaewon', city: 'Seoul', area: 'Itaewon', kind: 'Restaurant', cuisine: 'Plant-based',
    address: '117 Bogwang-ro, 2F, Yongsan-gu, Seoul', source: 'https://plantcafeseoul.com/plant-itaewon-menu/', checkedAt: '2026-12-02',
    menus: [
      { name: 'Peanut Soba Bowl', taste: taste(3, 4, 6, 1, 5, 2, 6), ingredients: ['peanut', 'noodles', 'wheat_flour', 'soy_sauce', 'soybean', 'sesame', 'vegetables'], allergens: ['peanuts', 'gluten', 'soy', 'seeds'], diet: 'vegan' },
      { name: 'Rigatoni Pomodoro Pasta', taste: taste(3, 5, 4, 1, 5, 1, 6), ingredients: ['pasta', 'wheat_flour', 'tomato', 'onion', 'garlic', 'olive_oil'], allergens: ['gluten'], diet: 'vegan' },
    ],
  },
  {
    id: 'onion-anguk', name: 'Café Onion Anguk', city: 'Seoul', area: 'Anguk', kind: 'Café',
    address: '5 Gyedong-gil, Jongno-gu, Seoul', source: 'https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=191156', checkedAt: '2026-12-02',
    menus: [
      { name: 'Vanilla Bean Latte', taste: taste(7, 1, 6, 3, 1, 0, 1), ingredients: ['coffee', 'milk', 'vanilla', 'sugar'], allergens: ['dairy'], diet: 'vegetarian' },
      { name: 'Salty Butter Bread', taste: taste(2, 1, 8, 0, 7, 0, 3), ingredients: ['bread', 'wheat_flour', 'butter', 'milk', 'yeast', 'salt'], allergens: ['dairy', 'gluten'], diet: 'vegetarian' },
    ],
  },
  {
    id: 'myeongdong-kyoja', name: 'Myeongdong Kyoja', city: 'Seoul', area: 'Myeongdong', kind: 'Restaurant', cuisine: 'Korean',
    address: '129 Toegye-ro, Jung-gu, Seoul', source: 'http://www.mdkj.co.kr/en/', checkedAt: '2026-12-02',
    menus: [
      { name: 'Kalguksu', taste: taste(1, 1, 5, 0, 6, 1, 9), ingredients: ['noodles', 'wheat_flour', 'chicken', 'pork', 'egg', 'onion', 'garlic', 'soy_sauce', 'soybean'], allergens: ['gluten', 'eggs', 'meat', 'soy'], diet: 'all-good' },
    ],
  },
  {
    id: 'dishoom-kings-cross', name: 'Dishoom King’s Cross', city: 'London', area: 'King’s Cross', kind: 'Restaurant',
    address: '5 Stable Street, London N1C 4AB', source: 'https://www.dishoom.com/kings-cross/', checkedAt: '2026-12-02',
    menus: [
      { name: 'Nalli Nihari Biryani', taste: taste(3, 2, 9, 1, 7, 7, 9), ingredients: ['lamb', 'chicken', 'rice', 'onion', 'wheat_flour', 'yogurt', 'milk', 'garlic', 'ginger', 'chili_pepper'], allergens: ['meat', 'gluten', 'dairy'], diet: 'all-good' },
    ],
  },
  {
    id: 'mildreds-soho', name: 'Mildreds Soho', city: 'London', area: 'Soho', kind: 'Restaurant',
    address: '45 Lexington Street, London W1F 9AN', source: 'https://www.mildreds.com/soho/', checkedAt: '2026-12-02',
    menus: [
      { name: 'Glazed Handmade Dumplings', taste: taste(4, 5, 4, 1, 6, 5, 8), ingredients: ['wheat_flour', 'soybean', 'miso', 'sesame', 'cucumber', 'ginger', 'chili_pepper'], allergens: ['gluten', 'soy', 'seeds'], diet: 'vegan' },
      { name: 'Shiitake Whipped Silken Tofu', taste: taste(1, 1, 5, 2, 5, 2, 9), ingredients: ['shiitake_mushroom', 'mushroom', 'tofu', 'soybean', 'ginger', 'curry_leaf'], allergens: ['soy'], diet: 'vegan' },
    ],
  },
  {
    id: 'monmouth-borough', name: 'Monmouth Coffee', city: 'London', area: 'Borough', kind: 'Café',
    address: '2 Park Street, London SE1 9AB', source: 'https://www.monmouthcoffee.co.uk/our-shops', checkedAt: '2026-12-02',
    menus: [
      { name: 'Black Filter Coffee', taste: taste(1, 6, 2, 8, 0, 0, 1), ingredients: ['coffee', 'water'], allergens: [], diet: 'vegan' },
    ],
  },
];
