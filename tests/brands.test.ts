import { describe, test, expect } from 'bun:test';
import type { Venue } from '../src/data/venues';
import { brandDisplayName, brandOf, clusterBrands, matchesBrandFilter } from '../src/lib/brands';
import { loadCityVenues } from '../src/data/cityVenues';

const place = (id: string, name: string, city: Venue['city']): Venue => ({ id, name, city, area: '', kind: 'Restaurant', address: '', source: '', checkedAt: '', menus: [] });

describe('chain brands', () => {
  test('curated boutique cafe and bakery brands are iconic without a branch minimum', () => {
    for (const name of ['Noxy Brothers - Spitalfields', 'Hagen Espresso Bar', 'HAGEN ESPRESSO BARS', 'Redemption Roasters', 'Saint Espresso', 'Rosslyn Coffee', 'Arôme Bakery']) {
      expect(brandOf(place(name, name, 'London'))?.tier).toBe('iconic');
      expect(matchesBrandFilter(place(name, name, 'London'), 'iconic')).toBe(true);
    }
    expect(brandOf(place('unrelated', 'Arome Cafe', 'London'))).toBeNull();
  });
  test('London boutique branches fold into one iconic card while keeping branch IDs', async () => {
    const london = await loadCityVenues('London');
    const noxy = london.filter(v => brandOf(v)?.name === 'Noxy Brothers');
    expect(noxy).toHaveLength(4);
    const cards = clusterBrands(noxy.map(venue => ({ venue })));
    expect(cards).toHaveLength(1);
    expect(cards[0].brand?.tier).toBe('iconic');
    expect(cards[0].branches.map(b => b.venue.id)).toEqual(noxy.map(v => v.id));
  });
  test('a home-country brand is iconic or local at home and a global chain abroad', () => {
    expect(brandOf(place('1', "GAIL's Bakery Southbank", 'London'))).toEqual({ name: "Gail's", tier: 'iconic', country: 'UK' });
    expect(brandOf(place('2', 'Costa Coffee @ Tesco', 'London'))?.tier).toBe('local');
    expect(brandOf(place('3', 'Ya Kun Kaya Toast', 'Singapore'))).toEqual({ name: 'Ya Kun Kaya Toast', tier: 'iconic', country: 'SG' });
    expect(brandOf(place('4', 'Old Chang Kee Boxhall', 'London'))?.tier).toBe('global');
    expect(brandOf(place('5', 'Pret A Manger', 'Singapore'))?.tier).toBe('global');
  });
  test('worldwide chains are global in every city', () => {
    for (const city of ['London', 'Singapore', 'Seoul'] as const) {
      expect(brandOf(place(`m-${city}`, "McDonald's Restaurants Ltd", city))?.tier).toBe('global');
      expect(brandOf(place(`s-${city}`, 'Starbucks Coffee Company', city))?.tier).toBe('global');
    }
    expect(brandOf(place('operator', "Kylu Limited t/a McDonald's", 'London'))?.name).toBe("McDonald's");
    expect(brandOf(place('concession', 'Buzz Cafe - Starbucks', 'London'))?.name).toBe('Starbucks');
    expect(brandOf(place('independent-coffee', 'Flying Coffee Bean', 'London'))).toBeNull();
  });
  test('Korean brands are matched on the Hangul name and read as iconic or local in Seoul', () => {
    const seoul = (name: string, localName: string): Venue => ({ ...place(localName, name, 'Seoul'), localName });
    expect(brandOf(seoul('Reondeonbeigeulmyujieom Anguk', '런던베이글뮤지엄 안국'))).toEqual({ name: 'London Bagel Museum', tier: 'iconic', country: 'KR', localName: '런던베이글뮤지엄' });
    expect(brandOf(seoul('Megaemjissikeopi Jongnojeom', '메가엠지씨커피 종로점'))?.tier).toBe('local');
    expect(brandOf(seoul('Paribageteu', '파리 바게트(동대문역점)'))?.name).toBe('Paris Baguette');
    expect(brandOf(seoul('Timholteun Gangnamjeom', '팀홀튼 강남점'))?.tier).toBe('global');
    expect(brandDisplayName(brandOf(seoul('Seolbing', '설빙 종각점'))!, 'ko')).toBe('설빙');
    expect(brandDisplayName(brandOf(seoul('Seolbing', '설빙 종각점'))!, 'en')).toBe('Sulbing');
    // A romanized Hangul name must not be mistaken for a Latin brand.
    expect(brandOf(seoul('Wasabi', '와사비'))).toBeNull();
    expect(brandOf(seoul('Eonieonjip', '어니언집'))).toBeNull();
  });
  test('Seoul leaves out worldwide mega chains at import and folds Korean chains into one card', async () => {
    const seoul = await loadCityVenues('Seoul');
    expect(seoul.filter(v => /스타벅스|커피빈|던킨|배스킨라빈스|맥도날드|버거킹|서브웨이|써브웨이/.test(v.localName ?? ''))).toHaveLength(0);
    const cards = clusterBrands(seoul.map(venue => ({ venue })));
    expect(cards.filter(c => c.brand?.name === 'Ediya Coffee')).toHaveLength(1);
    expect(cards.find(c => c.brand?.name === 'Ediya Coffee')!.branches.length).toBeGreaterThan(100);
    expect(cards.find(c => c.brand?.name === 'Taegeukdang')!.brand!.tier).toBe('iconic');
  });
  test('London leaves out the approved worldwide mega chains but keeps smaller foreign chains', async () => {
    const london = await loadCityVenues('London');
    const excluded = ['Starbucks', 'The Coffee Bean & Tea Leaf', "Dunkin'", 'Baskin Robbins', 'Krispy Kreme', 'Caffe Pascucci', 'Gong Cha', "McDonald's", 'Burger King', 'Subway', 'KFC'];
    for (const name of excluded) expect(london.some(v => brandOf(v)?.name === name)).toBe(false);
    // Operator prefixes and station/forecourt suffixes must not leave a mega-chain branch searchable.
    expect(london.some(v => /mc ?donalds?|starbucks|subway/i.test(v.name))).toBe(false);
    expect(london.some(v => brandOf(v)?.name === 'Chipotle')).toBe(true);
    expect(london.some(v => brandOf(v)?.name === 'Five Guys')).toBe(true);
  });
  test('Heytea remains a global chain with bilingual names and one card per city', async () => {
    for (const city of ['London', 'Singapore', 'Seoul'] as const) {
      for (const name of ['Heytea', 'HEY TEA', 'Heytea Holborn', 'Hey Tea Baker?s Street']) {
        const venue = place(`${city}-${name}`, name, city);
        expect(brandOf(venue)?.name).toBe('Heytea');
        expect(brandOf(venue)?.tier).toBe('global');
        expect(matchesBrandFilter(venue, 'all')).toBe(false);
        expect(matchesBrandFilter(venue, 'global')).toBe(true);
      }
    }
    const korean = { ...place('ko', 'HEYTEA', 'Seoul'), localName: '헤이티(HEYTEA) 가로수길점' };
    expect(brandDisplayName(brandOf(korean)!, 'ko')).toBe('헤이티');
    expect(brandOf(place('lookalike', 'Hey Teapot Cafe', 'London'))).toBeNull();
    const london = (await loadCityVenues('London')).filter(v => brandOf(v)?.name === 'Heytea');
    const seoul = (await loadCityVenues('Seoul')).filter(v => brandOf(v)?.name === 'Heytea');
    expect(london).toHaveLength(8);
    expect(seoul).toHaveLength(2);
    const cards = clusterBrands([...london, ...seoul].map(venue => ({ venue })));
    expect(cards).toHaveLength(2);
    expect(cards.map(c => c.branches.length)).toEqual([8, 2]);
    expect(cards.flatMap(c => c.branches.map(b => b.venue.id))).toEqual([...london, ...seoul].map(v => v.id));
  });
  test('look-alike names stay independent', () => {
    for (const name of ['Costa Verde', "Wendy's Fish Bar", 'Popeyes Fish And Chips', "Leon's Grill", 'Wasabi Tei Japanese Cuisine', 'The Crown', 'Tian Tian Seafood Restaurant']) {
      expect(brandOf(place(name, name, 'London'))).toBeNull();
    }
  });
  test('one card per chain per city, in list order, with every branch inside', () => {
    const rows = [place('a', 'Dishoom Kings Cross', 'London'), place('b', 'Luigi', 'London'), place('c', 'Dishoom', 'London'), place('d', 'Subway', 'London'), place('e', 'Subway', 'Singapore')].map(venue => ({ venue }));
    const cards = clusterBrands(rows);
    expect(cards.map(c => c.venue.id)).toEqual(['a', 'b', 'd', 'e']);
    expect(cards[0].branches.map(b => b.venue.id)).toEqual(['a', 'c']);
    expect(cards[1].brand).toBeNull();
    expect(cards[1].branches).toHaveLength(1);
  });
  test('brand filters separate independents, iconic, local and global chains', () => {
    const [gails, costa, subway, luigi] = [place('g', "Gail's", 'London'), place('c', 'Costa', 'London'), place('s', 'Subway', 'London'), place('l', 'Luigi', 'London')];
    expect([gails, costa, subway, luigi].map(v => matchesBrandFilter(v, 'independent'))).toEqual([false, false, false, true]);
    expect([gails, costa, subway, luigi].map(v => matchesBrandFilter(v, 'iconic'))).toEqual([true, false, false, false]);
    expect([gails, costa, subway, luigi].map(v => matchesBrandFilter(v, 'local'))).toEqual([false, true, false, false]);
    expect([gails, costa, subway, luigi].map(v => matchesBrandFilter(v, 'global'))).toEqual([false, false, true, false]);
    // The default list hides global chains; they show only under their own filter.
    expect([gails, costa, subway, luigi].map(v => matchesBrandFilter(v, 'all'))).toEqual([true, true, false, true]);
  });
  test('London chains fold into far fewer cards than branches', async () => {
    const london = (await loadCityVenues('London')).map(venue => ({ venue }));
    const cards = clusterBrands(london);
    expect(cards.find(c => c.brand?.name === 'Pret A Manger')!.branches.length).toBeGreaterThan(200);
    expect(cards.filter(c => c.brand?.name === 'Pret A Manger')).toHaveLength(1);
    expect(london.length - cards.length).toBeGreaterThan(2000);
  });
});
