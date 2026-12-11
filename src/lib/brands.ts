import type { City, Venue } from '../data/venues';

/**
 * Chain brands are recognised from a curated directory, never guessed from repeated names: shared names such as
 * "The Crown" belong to unrelated owners. Each brand has one home country; a brand is "iconic" or "local" only in
 * its home country and a "global" chain everywhere else, so a new city needs only its country here plus its brands.
 */
export type Country = 'UK' | 'SG' | 'KR';
export type BrandTier = 'iconic' | 'local' | 'global';
export const brandTiers: BrandTier[] = ['iconic', 'local', 'global'];
export const cityCountry: Record<City, Country> = { London: 'UK', Singapore: 'SG', Seoul: 'KR' };
export const countryFlag: Record<Country, string> = { UK: '🇬🇧', SG: '🇸🇬', KR: '🇰🇷' };

export interface Brand { name: string; home: Country | null; iconic: boolean; pattern: string }
const brand = (home: Country | null, iconic: boolean) => (name: string, pattern: string): Brand => ({ name, home, iconic, pattern });
const world = brand(null, false);
const ukIcon = brand('UK', true), uk = brand('UK', false);
const sgIcon = brand('SG', true), sg = brand('SG', false);
const kr = brand('KR', false);

/** Patterns run against the lower-cased name with accents and apostrophes removed. */
export const brands: Brand[] = [
  // Multinational chains, or chains away from their home country
  world("McDonald's", '^mc ?donalds?\\b'), world('Subway', '^subway\\b'), world('KFC', '^(kfc|kentucky fried chicken)\\b'),
  world('Burger King', '^burger king\\b'), world("Domino's", '^dominos\\b'), world('Pizza Hut', '^pizza hut\\b'),
  world("Papa John's", '^papa johns?\\b'), world('Starbucks', '^starbucks\\b'), world('Five Guys', '^five guys\\b'),
  world('Popeyes', '^popeyes\\b(?! fish)'), world('Wingstop', '^wingstop\\b'), world('Taco Bell', '^taco bell\\b'),
  world('Chipotle', '^chipotle\\b'), world("Wendy's", '^wendys\\b(?! fish)'), world('Krispy Kreme', '^krispy kreme\\b'),
  world("Dunkin'", '^dunkin\\b'), world('Shake Shack', '^shake shack\\b'), world('Slim Chickens', '^slim chickens\\b'),
  world('Tim Hortons', '^tim hortons\\b'), world('Jollibee', '^jollibee\\b'), world("Nando's", '^nandos\\b'),
  world('Joe & The Juice', '^joe (&|and) the juice\\b'), world('Blank Street', '^blank street\\b'),
  world('Ole & Steen', '^ole (&|and) steen\\b'), world('Amorino', '^amorino\\b'), world('German Doner Kebab', '^german doner kebab\\b'),
  world('Din Tai Fung', '^din tai fung\\b'), world('Luckin Coffee', '^luckin\\b'), world('MOS Burger', '^mos burger\\b'),
  world('Genki Sushi', '^genki sushi\\b'), world('The Coffee Bean & Tea Leaf', '^(the )?coffee bean\\b'),
  world('Haidilao', '^hai ?di ?lao\\b'), world('Häagen-Dazs', '^haagen[ -]?dazs\\b'),
  // United Kingdom
  ukIcon('Dishoom', '^dishoom\\b'), ukIcon("Gail's", '^gails\\b'), ukIcon('Greggs', '^greggs\\b'), ukIcon('Pret A Manger', '^pret\\b'),
  ukIcon('Franco Manca', '^franco manca\\b'), ukIcon('Flat Iron', '^flat iron\\b'), ukIcon('Honest Burgers', '^honest burgers?\\b'),
  ukIcon('Hawksmoor', '^hawksmoor\\b'), ukIcon('Wagamama', '^wagamama\\b'), ukIcon('PizzaExpress', '^pizza ?express\\b'),
  ukIcon('Pizza Pilgrims', '^pizza pilgrims\\b'), ukIcon('The Ivy', '^the ivy\\b'), ukIcon('Wahaca', '^wahaca\\b'),
  ukIcon('Kricket', '^kricket\\b'), ukIcon('Blacklock', '^blacklock\\b'), ukIcon('Leon', '^leon\\b'), ukIcon('itsu', '^itsu\\b'),
  ukIcon('Hotel Chocolat', '^hotel chocolat\\b'),
  // Boutique cafe/bakery signatures: match curated brands, not generic cafe names.
  ukIcon('Noxy Brothers', '^noxy brothers\\b'), ukIcon('Hagen Espresso Bar', '^hagen espresso bars?\\b'),
  ukIcon('Redemption Roasters', '^redemption roasters\\b'), ukIcon('Saint Espresso', '^saint espresso\\b'),
  ukIcon('Rosslyn Coffee', '^rosslyn coffee\\b'), ukIcon('Arome Bakery', '^arome bakery\\b'),
  uk('Costa Coffee', '^costa\\b(?! (verde|azul|del|brava|rica)\\b)'), uk('Caffè Nero', '^caffe nero\\b'), uk("Morley's", '^morleys\\b'), uk("Pepe's Piri Piri", '^pepes\\b'),
  uk('Black Sheep Coffee', '^black sheep coffee\\b'), uk('Benugo', '^benugo\\b'), uk('Wasabi', '^wasabi\\b(?! tei)'),
  uk("Sam's Chicken", '^sams chicken\\b'), uk('Chicken Cottage', '^chicken cottage\\b'), uk('Fireaway', '^fireaway\\b'),
  uk('Tortilla', '^tortilla\\b'), uk('MooBoo', '^mooboo\\b'), uk('Creams', '^creams\\b'), uk('Chaiiwala', '^chaiiwala\\b'),
  uk('Tops Pizza', '^tops pizza\\b'), uk('Favorite Chicken', '^favorite (fried )?chicken\\b'), uk("Rosa's Thai", '^rosas thai\\b'),
  uk('Zizzi', '^zizzi\\b'), uk('YO! Sushi', '^yo!? ?sushi\\b'), uk('Pasta Evangelists', '^pasta evangelists\\b'),
  uk('Urban Baristas', '^urban baristas\\b'), uk('Honi Poke', '^honi poke\\b'), uk('Farmer J', '^farmer j\\b'),
  uk('Côte', '^cote\\b'), uk('WatchHouse', '^watchhouse\\b'), uk("Kaspa's", '^kaspas\\b'), uk('Kokoro', '^kokoro\\b'),
  uk('Prezzo', '^prezzo\\b'), uk('Caffè Concerto', '^caffe concerto\\b'), uk('Yard Sale Pizza', '^yard sale pizza\\b'),
  uk('Dixy Chicken', '^dixy\\b'), uk('Chopstix', '^chopstix\\b'), uk('Atis', '^atis\\b'), uk("Bill's", '^bills (restaurant|[a-z]+ restaurant)\\b'),
  uk('Gourmet Burger Kitchen', '^(gbk|gourmet burger kitchen)\\b'), uk('ASK Italian', '^ask italian\\b'),
  // Singapore
  sgIcon('Ya Kun Kaya Toast', '^ya ?kun\\b'), sgIcon('Toast Box', '^toast box\\b'), sgIcon('Killiney Kopitiam', '^killiney\\b'),
  sgIcon('Bengawan Solo', '^bengawan solo\\b'), sgIcon('Old Chang Kee', '^old chang kee\\b'), sgIcon('Song Fa Bak Kut Teh', '^song fa\\b'),
  sgIcon('Jumbo Seafood', '^jumbo seafood\\b'), sgIcon('Tian Tian Hainanese Chicken Rice', '^tian tian (hainanese )?chicken rice\\b'),
  sgIcon('Boon Tong Kee', '^boon tong kee\\b'), sgIcon('BreadTalk', '^breadtalk\\b'), sgIcon('Bacha Coffee', '^bacha coffee\\b'),
  sg('Crystal Jade', '^crystal jade\\b'), sg('Paradise Dynasty', '^paradise dynasty\\b'), sg('PS.Cafe', '^ps\\.? ?cafe\\b'),
  sg('Tiong Bahru Bakery', '^tiong bahru bakery\\b'),
  // South Korea
  kr('Paris Baguette', '^paris baguette\\b'),
];

const clean = (name: string) => name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’`]/g, '').replace(/\s+/g, ' ').trim();
const matchers = brands.map(b => new RegExp(b.pattern));
const anyBrand = new RegExp(brands.map(b => `(?:${b.pattern})`).join('|'));

export interface VenueBrand { name: string; tier: BrandTier; country: Country }
const cache = new WeakMap<Venue, VenueBrand | null>();

/** The chain a venue belongs to and how it reads in that venue's city, or null for an independent place. */
export function brandOf(venue: Venue): VenueBrand | null {
  const known = cache.get(venue);
  if (known !== undefined) return known;
  const name = clean(venue.name);
  let found: VenueBrand | null = null;
  if (anyBrand.test(name)) {
    const b = brands[matchers.findIndex(m => m.test(name))];
    const country = cityCountry[venue.city];
    found = { name: b.name, country, tier: b.home !== country ? 'global' : b.iconic ? 'iconic' : 'local' };
  }
  cache.set(venue, found);
  return found;
}

export type BrandFilter = 'all' | 'independent' | BrandTier;
export const brandFilters: BrandFilter[] = ['all', 'independent', 'iconic', 'local', 'global'];
export const brandFilterFromParam = (value: string | null): BrandFilter => brandFilters.includes(value as BrandFilter) ? value as BrandFilter : 'all';
/** "all" is the default browsing list: it leaves out global chains, which appear only under their own filter. */
export function matchesBrandFilter(venue: Venue, filter: BrandFilter): boolean {
  const b = brandOf(venue);
  if (filter === 'all') return b?.tier !== 'global';
  return filter === 'independent' ? !b : b?.tier === filter;
}

/** One card per chain per city: the first (best-ranked) branch leads and the rest fold under it, keeping list order. */
export function clusterBrands<T extends { venue: Venue }>(rows: T[]): (T & { brand: VenueBrand | null; branches: T[] })[] {
  const groups = new Map<string, T & { brand: VenueBrand | null; branches: T[] }>();
  const out: (T & { brand: VenueBrand | null; branches: T[] })[] = [];
  for (const row of rows) {
    const b = brandOf(row.venue);
    const key = b && `${row.venue.city}|${b.name}`;
    const group = key ? groups.get(key) : undefined;
    if (group) { group.branches.push(row); continue; }
    const card = { ...row, brand: b, branches: [row] };
    if (key) groups.set(key, card);
    out.push(card);
  }
  return out;
}
