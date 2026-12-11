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

export interface Brand { name: string; home: Country | null; iconic: boolean; pattern: string; localName?: string }
const brand = (home: Country | null, iconic: boolean) => (name: string, pattern: string): Brand => ({ name, home, iconic, pattern });
const world = brand(null, false);
const ukIcon = brand('UK', true), uk = brand('UK', false);
const sgIcon = brand('SG', true), sg = brand('SG', false);
/** Korean brands: `localName` is shown on Korean screens; `ko` is the Hangul pattern (spelling variants) matched on the venue's Hangul name. */
const hangul = (home: Country | null, iconic: boolean) => (name: string, localName: string, ko = localName, latin?: string): Brand =>
  ({ name, home, iconic, localName, pattern: `^(?:\\(주\\)|㈜|주식회사)? ?(?:${ko})${latin ? `|${latin}` : ''}` });
const krIcon = hangul('KR', true), kr = hangul('KR', false), worldKo = hangul(null, false);

/** Patterns run against the lower-cased name with accents and apostrophes removed. */
export const brands: Brand[] = [
  // Multinational chains, or chains away from their home country
  world("McDonald's", '\\bmc ?donalds?\\b'), world('Subway', '\\bsubway\\b'), world('KFC', '\\b(kfc|kentucky fried chicken)\\b'),
  world('Burger King', '\\bburger king\\b'), world("Domino's", '^dominos\\b'), world('Pizza Hut', '^pizza hut\\b'),
  world("Papa John's", '^papa johns?\\b'), world('Starbucks', '\\bstarbucks\\b'), world('Five Guys', '^five guys\\b'),
  world('Popeyes', '^popeyes\\b(?! fish)'), world('Wingstop', '^wingstop\\b'), world('Taco Bell', '^taco bell\\b'),
  world('Chipotle', '^chipotle\\b'), world("Wendy's", '^wendys\\b(?! fish)'), world('Krispy Kreme', '\\bkrispy kreme\\b'),
  world("Dunkin'", '\\bdunkin\\b'), world('Shake Shack', '^shake shack\\b'), world('Slim Chickens', '^slim chickens\\b'),
  world('Tim Hortons', '^tim hortons\\b'), world('Jollibee', '^jollibee\\b'), world("Nando's", '^nandos\\b'),
  world('Joe & The Juice', '^joe (&|and) the juice\\b'), world('Blank Street', '^blank street\\b'),
  world('Ole & Steen', '^ole (&|and) steen\\b'), world('Amorino', '^amorino\\b'), world('German Doner Kebab', '^german doner kebab\\b'),
  world('Din Tai Fung', '^din tai fung\\b'), world('Luckin Coffee', '^luckin\\b'), world('MOS Burger', '^mos burger\\b'),
  world('Genki Sushi', '^genki sushi\\b'), world('The Coffee Bean & Tea Leaf', '^(the )?coffee bean\\b'),
  world('Haidilao', '^hai ?di ?lao\\b'), world('Häagen-Dazs', '^haagen[ -]?dazs\\b'),
  world('Baskin Robbins', '^baskin[ -]?robbins\\b'), world('Caffe Pascucci', '\\b(caffe )?pascucci\\b'), world('Gong Cha', '\\bgong ?cha\\b'),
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
  // Seoul's worldwide mega chains (Starbucks, Dunkin', Gong Cha...) are dropped by scripts/import-seoul-licences.py.
  worldKo('Tim Hortons', '팀홀튼'), worldKo('Godiva', '고디바', '고디바', '^godiva\\b'), worldKo('ChaPanda', '차백도'), worldKo("Auntie Anne's", '앤티앤스', '앤티앤스', '^auntie annes\\b'),
  worldKo('Heytea', '헤이티', '헤이티', '^hey ?tea\\b'),
  worldKo('Tartine Bakery', '타르틴', '타르틴', '^tartine bakery\\b'), worldKo('Gontran Cherrier', '곤트란쉐리에', '곤트란 ?쉐리에', '^gontran cherrier\\b'),
  // Signature and boutique cafes, bakeries and tea houses
  krIcon('Cafe Onion', '카페 어니언', '(카페 ?)?어니언 ?(안국|성수|미아|베이커리|$)', '^cafe onion\\b'), krIcon('London Bagel Museum', '런던베이글뮤지엄', '런던 ?베이글 ?뮤지엄', '^london ?bagel ?museum\\b'),
  krIcon('Taegeukdang', '태극당'), krIcon('Napoleon Bakery', '나폴레옹과자점', '나폴레옹 ?(과자점|제과점)'), krIcon('Kim Young Mo Bakery', '김영모과자점', '김영모 ?(과자점|제과점)'),
  krIcon('Richemont Bakery', '리치몬드과자점', '리치몬드 ?과자점|리치몬드\\('), krIcon('Artisan Bakers', '아티장베이커스', '아티장 ?베이커스'), krIcon('Our Bakery', '아우어베이커리', '아우어 ?베이커리'),
  krIcon('Knotted', '노티드'), krIcon('Camel Coffee', '카멜커피', '카멜 ?커피'), krIcon('Terarosa', '테라로사', '(학산 ?)?테라로사'), krIcon('Osulloc', '오설록'),
  krIcon('Sulbing', '설빙'), krIcon('Cafe Layered', '레이어드'), krIcon('Coffee Libre', '커피리브레', '커피 ?리브레'), krIcon('Mildo', '밀도', '밀도 ?현대|밀도$'),
  // Everyday Korean chains
  kr('Paris Baguette', '파리바게뜨', '파리 ?바게[뜨트]', '^paris baguette\\b'), kr('Tous Les Jours', '뚜레쥬르', '뚜레 ?쥬르'), kr('Paris Croissant', '파리크라상', '파리 ?크라상'),
  kr('Mega MGC Coffee', '메가MGC커피', '메가 ?(엠지씨|MGC|커피)|MEGA ?(MGC ?)?COFFEE'), kr('Compose Coffee', '컴포즈커피', '컴포즈 ?커피'), kr('Ediya Coffee', '이디야'),
  kr('Mammoth Coffee', '매머드커피', '[매메]머드 ?(익스프레스|커피)'), kr("Paik's Coffee", '빽다방'), kr('A Twosome Place', '투썸플레이스', '투썸 ?플레이스'),
  kr('Hollys', '할리스'), kr('Angel-in-us', '엔제리너스', '엔[제젤]리너스'), kr('Tom N Toms', '탐앤탐스'), kr('Paul Bassett', '폴바셋', '폴 ?바셋'), kr('Artisée', '아티제', '(보나비 ?)?아티제'),
  kr('Woozi Coffee', '우지커피', '우지 ?커피'), kr('The Venti', '더벤티', '더 ?벤티'), kr('Ten Percent Coffee', '텐퍼센트', '텐 ?퍼센트'), kr('Banapresso', '바나프레소'),
  kr('Baeguk Coffee', '백억커피', '백억 ?커피'), kr('Dessert39', '디저트39', '디저트 ?39'), kr('Coffee Bay', '커피베이', '커피 ?베이'), kr('Coffee Nine', '커피나인', '커피 ?나인'),
  kr('Yoajung', '요아정', '(카페 ?)?요아정'), kr('Coco Hodo', '코코호도', '코코 ?호도'), kr('Caffeine Addicted', '카페인중독', '카페인 ?중독'), kr('Coffee Sapiens', '커피사피엔스', '커피 ?사피엔스'),
  kr('Baekmidang', '백미당'), kr('Cafe Gate', '카페게이트', '카페 ?게이트'), kr('Waffle University', '와플대학', '와플 ?대학'), kr('Brudda Coffee', '브루다커피', '브루다 ?커피'),
  kr('Bread & Co.', '브레댄코'), kr('Yogerpresso', '요거프레소'), kr('Amasvin', '아마스빈'), kr('Hasamdong Coffee', '하삼동커피', '하삼동 ?커피'),
  kr('Bluesharks', '블루샥'), kr('Manlab Coffee', '만랩커피', '만랩 ?커피'), kr('Gamsung Coffee', '감성커피', '감성 ?커피'), kr('The Liter', '더리터', '더 ?리터'), kr('Caffe Bene', '카페베네', '카페 ?베네'),
];

const clean = (name: string) => name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’`]/g, '').normalize('NFC').replace(/\s+/g, ' ').trim();
const matchers = brands.map(b => new RegExp(b.pattern, 'i'));
const anyBrand = new RegExp(brands.map(b => `(?:${b.pattern})`).join('|'), 'i');

export interface VenueBrand { name: string; tier: BrandTier; country: Country; localName?: string }
/** The brand's name for the UI language: Korean screens use the Hangul name when the brand has one. */
export const brandDisplayName = (b: Pick<VenueBrand, 'name' | 'localName'>, lang: 'en' | 'ko') => lang === 'ko' ? b.localName || b.name : b.name;
const cache = new WeakMap<Venue, VenueBrand | null>();

/** The chain a venue belongs to and how it reads in that venue's city, or null for an independent place. */
export function brandOf(venue: Venue): VenueBrand | null {
  const known = cache.get(venue);
  if (known !== undefined) return known;
  // A venue with a Hangul name is matched on it alone: its romanization (와사비 → "Wasabi") must not read as a Latin brand.
  const names = venue.localName && /[가-힣]/.test(venue.localName) ? [venue.localName] : [venue.name];
  const name = names.map(clean).find(n => anyBrand.test(n));
  let found: VenueBrand | null = null;
  if (name) {
    const b = brands[matchers.findIndex(m => m.test(name))];
    const country = cityCountry[venue.city];
    found = { name: b.name, country, tier: b.home !== country ? 'global' : b.iconic ? 'iconic' : 'local', ...(b.localName ? { localName: b.localName } : {}) };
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
