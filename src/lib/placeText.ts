import type { Lang } from '@/lib/i18n';

// Korean display text for venue data (cities, areas, cuisines, menus, badges, ingredients).
// It lives apart from i18nKo.ts so it downloads only with the restaurant screens.
// Venue names are not translated here: see venueNames.ts.

const cityKo: Record<string, string> = { Seoul: '서울', London: '런던', Singapore: '싱가포르', Shanghai: '상하이', 'New York': '뉴욕', Dubai: '두바이', Tokyo: '도쿄', Bangkok: '방콕', Paris: '파리', Barcelona: '바르셀로나', Rome: '로마', 'Mega City': '메가시티', 'Gourmet City': '고메 시티' };

const areaKo: Record<string, string> = {
  // Seoul
  Itaewon: '이태원', Anguk: '안국', Myeongdong: '명동', 'Gangnam-gu': '강남구', 'Gwangjin-gu': '광진구', 'Jung-gu': '중구',
  'Gangseo-gu': '강서구', 'Jongno-gu': '종로구', 'Seongdong-gu': '성동구', 'Yongsan-gu': '용산구', 'Seocho-gu': '서초구',
  'Eunpyeong-gu': '은평구', 'Seongbuk-gu': '성북구', 'Songpa-gu': '송파구', 'Gangdong-gu': '강동구', 'Jungnang-gu': '중랑구',
  'Dongjak-gu': '동작구', 'Nowon-gu': '노원구', 'Seodaemun-gu': '서대문구', 'Gangbuk-gu': '강북구', 'Yangcheon-gu': '양천구',
  'Gwanak-gu': '관악구', 'Yeongdeungpo-gu': '영등포구', 'Geumcheon-gu': '금천구', 'Dongdaemun-gu': '동대문구', 'Mapo-gu': '마포구',
  'Guro-gu': '구로구', 'Dobong-gu': '도봉구',
  // London
  'King’s Cross': '킹스크로스', Soho: '소호', Borough: '버러', Marylebone: '메릴본', 'Notting Hill': '노팅힐', London: '런던',
  'Borough Market': '버러 마켓', Temple: '템플', Islington: '이즐링턴', Hackney: '해크니', Westminster: '웨스트민스터',
  'Kensington & Chelsea': '켄싱턴·첼시', 'Kensington and Chelsea': '켄싱턴·첼시', 'Tower Hamlets': '타워햄리츠', Camden: '캠던',
  'City of London': '시티 오브 런던', Lambeth: '램버스', Southwark: '서더크', 'Hammersmith and Fulham': '해머스미스·풀럼',
  Wandsworth: '원즈워스', Lewisham: '루이셤', Haringey: '해링게이', Croydon: '크로이던', Sutton: '서턴',
  'Barking and Dagenham': '바킹·대거넘', Merton: '머턴', Harrow: '해로', Enfield: '엔필드', Bexley: '벡슬리',
  'Richmond upon Thames': '리치먼드어폰템스', Bromley: '브롬리', Havering: '헤이버링', Redbridge: '레드브리지', Hounslow: '하운즐로',
  'Waltham Forest': '월섬포리스트', Hillingdon: '힐링던', Brent: '브렌트', Newham: '뉴엄', Greenwich: '그리니치', Barnet: '바넷',
  Ealing: '일링', 'Kingston upon Thames': '킹스턴어폰템스',
  // Singapore districts; street-level areas are built word by word below
  Orchard: '오차드', Chinatown: '차이나타운', Singapore: '싱가포르',
};

// Singapore hawker centres are listed by street, so their areas are transliterated one word at a time.
const areaWordKo: Record<string, string> = {
  Road: '로드', Street: '스트리트', Ave: '애비뉴', Avenue: '애비뉴', Drive: '드라이브', Crescent: '크레센트', Lane: '레인',
  Central: '센트럴', Place: '플레이스', Rise: '라이즈', Walk: '워크', Way: '웨이', Link: '링크', Close: '클로즈', Bow: '보우',
  Plaza: '플라자', Terrace: '테라스', View: '뷰', Parkway: '파크웨이', Gardens: '가든스', Garden: '가든', Park: '파크', Ring: '링',
  North: '노스', South: '사우스', East: '이스트', West: '웨스트', Upper: '어퍼', New: '뉴', Old: '올드', Market: '마켓',
  Village: '빌리지', Reservoir: '레저부아', Airport: '에어포트', Bridge: '브리지', Beach: '비치', Cross: '크로스', Coast: '코스트',
  Lorong: '로롱', Jalan: '잘란', Bukit: '부킷', Halt: '홀트', Parade: '퍼레이드', Marina: '마리나', Bay: '베이',
  Commonwealth: '커먼웰스', Seng: '셍', Poh: '포', Onan: '오난', Beo: '베오', Clemenceau: '클레망소', Adam: '아담',
  Mambong: '맘봉', Kensington: '켄싱턴', Jurong: '주롱', Marine: '마린', Woodlands: '우드랜즈', Marsiling: '마실링',
  Mei: '메이', Chin: '친', Changi: '창이', Pasir: '파시르', Ris: '리스', Queen: '퀸', Redhill: '레드힐', Sims: '심스',
  Smith: '스미스', Yung: '융', Sheng: '셩', Tampines: '탬피니스', Teban: '테반', Telok: '텔록', Blangah: '블랑아',
  Toa: '토아', Payoh: '파요', Tanjong: '탄종', Pagar: '파가', Shunfu: '순푸', Ang: '앙', Mo: '모', Kio: '키오', Bedok: '베독',
  Bendemeer: '벤데미어', Buffalo: '버팔로', Boon: '분', Lay: '레이', Keng: '켕', Aljunied: '알주니드', Merah: '메라',
  Cambridge: '케임브리지', Panjang: '판장', Circuit: '서킷', Hougang: '호우강', Clementi: '클레멘티', Empress: '엠프레스',
  Eunos: '유노스', Geylang: '겔랑', Bahru: '바루', Serai: '세라이', Ghim: '김', Moh: '모', Haig: '헤이그', Havelock: '해브록',
  Holland: '홀랜드', Batu: '바투', Kukoh: '쿠코', Whampoa: '왐포아', Yishun: '이슌', Margaret: '마거릿', Anchorvale: '앵커베일',
  Sengkang: '셍캉', Punggol: '풍골', Canberra: '캔버라', Senja: '센자', Compassvale: '컴퍼스베일', Batok: '바톡',
  Woodleigh: '우들리', Seh: '세', Chuan: '추안', Maxwell: '맥스웰', Kadayanallur: '카다야날루르', Serangoon: '세랑군',
  Thomson: '톰슨', Tanglin: '탕린', Besar: '베사르', Zion: '자이언',
};

const cuisineKo: Record<string, string> = {
  Restaurant: '식당', 'Café': '카페', 'Hawker centre': '호커 센터', French: '프렌치', 'Korean Beef Ribs': '소갈비',
  'Japanese Kaiseki': '일식 가이세키', 'Korean Beef BBQ': '소고기 구이', 'New Korean': '뉴 코리안', 'Modern Korean': '모던 한식',
  'Modern Japanese': '모던 일식', Chinese: '중식', 'Beijing Chinese': '베이징 요리', Contemporary: '컨템포러리', Italian: '이탈리안',
  'Hanwoo Omakase': '한우 오마카세', "Korean Table d'hôte": '한정식', Sushi: '스시', Japanese: '일식',
  'Innovative Cuisine': '이노베이티브', 'Korean noodles & dumplings': '국수·만두', 'Spicy Korean seafood stew': '해물탕·매운탕',
  'Korean table': '한식 백반', 'Korean grill': '한식 구이', 'Korean soup': '국밥·탕', 'Korean duck': '오리 요리', Bakery: '베이커리',
  'Jokbal & bossam': '족발·보쌈', 'Japanese seafood': '일식 해산물', 'Pork cutlet': '돈가스', 'Modern European': '모던 유러피언',
  'Italian (Venetian)': '이탈리안(베네치아)', 'Neapolitan Pizza': '나폴리 피자', 'West African': '서아프리카 요리', Pizza: '피자',
  Ethiopian: '에티오피아 요리', Greek: '그리스 요리', 'Burgers & grill': '버거·그릴', 'Burger & grill': '버거·그릴',
  'British pub': '영국식 펍', Mexican: '멕시코 요리', Korean: '한식', Indian: '인도 요리', 'Japanese noodles': '일본 라멘·면 요리',
  'Middle Eastern': '중동 요리', Turkish: '터키 요리', 'Turkish grill': '터키식 그릴', Vietnamese: '베트남 요리',
  'Spanish tapas': '스페인 타파스', Thai: '태국 요리', 'Dessert & patisserie': '디저트·파티세리', Dessert: '디저트',
  'Chocolate shop': '초콜릿 전문점', Chocolate: '초콜릿', 'Pub & bar': '펍·바', 'Sandwiches & salads': '샌드위치·샐러드',
  'Fried & grilled chicken': '치킨', Takeaway: '테이크아웃', Caribbean: '카리브 요리', 'Fish & chips': '피시 앤 칩스',
  'Plant-based': '채식·비건', 'Kaya toast & kopi': '카야 토스트·코피', 'Coffee house': '커피 하우스',
  'Cantonese & dim sum': '광둥 요리·딤섬', 'Xiao long bao': '샤오롱바오', 'Hainanese chicken rice': '하이난 치킨라이스',
  Vegetarian: '채식', 'Chilli crab & seafood': '칠리 크랩·해산물', 'Bak kut teh': '바쿠테', 'Malay & Indonesian': '말레이·인도네시아 요리',
  'Taiwanese dumplings': '대만식 만두', Laksa: '락사', 'Dim sum': '딤섬', 'Dim sum & dumplings': '딤섬·만두',
  'Kueh & cakes': '쿠에·케이크', 'Tea salon': '티 살롱', Peranakan: '페라나칸 요리', 'Mixed menu': '다양한 메뉴',
  'Hawker classics': '호커 대표 메뉴', 'Korean street food': '분식', 'Shabu-shabu': '샤브샤브', 'Korean chicken': '닭요리',
  'Grilled eel & fish': '장어·생선구이', Western: '양식', Buffet: '뷔페',
};

const hawkerFoodKo: Record<string, string> = {
  'chwee kueh': '츄이쿠에', 'lor mee': '로미', pau: '파오', 'army stew': '부대찌개', chendol: '첸돌', satay: '사테',
  'BBQ stingray': '가오리 바비큐', 'oyster omelette': '굴 오믈렛', 'nasi lemak': '나시르막', 'mee rebus': '미르부스',
  'carrot cake': '캐럿 케이크', 'BBQ chicken wings': '바비큐 닭날개', 'ban mian': '반미엔', 'fish soup': '생선탕',
  'Hainanese chicken rice': '하이난 치킨라이스', rojak: '로작', 'BBQ seafood': '해산물 바비큐',
};

const menuKo: Record<string, string> = {
  'Peanut Soba Bowl': '땅콩 소바 볼', 'Rigatoni Pomodoro Pasta': '리가토니 포모도로 파스타', 'Vanilla Bean Latte': '바닐라 빈 라테',
  'Salty Butter Bread': '소금 버터빵', Kalguksu: '칼국수', 'Nalli Nihari Biryani': '날리 니하리 비리야니',
  'Glazed Handmade Dumplings': '글레이즈드 수제 만두', 'Shiitake Whipped Silken Tofu': '표고버섯 휩 연두부',
  'Black Filter Coffee': '블랙 필터 커피',
};

const designationKo: Record<string, string> = {
  'Blue Ribbon 3': '블루리본 3개', 'Exemplary Restaurant': '모범음식점', 'Baeknyeon-gage': '백년가게', 'FSA hygiene 5': 'FSA 위생등급 5', 'FSA hygiene 4': 'FSA 위생등급 4',
  'FSA hygiene 3 · good hygienic food handling': 'FSA 위생등급 3 · 위생적 취급 우수',
  'FSA hygiene 3 · good cleanliness': 'FSA 위생등급 3 · 청결도 우수',
  'SFA Grade A': 'SFA A등급', 'SFA Grade B': 'SFA B등급', 'NEA hawker centre': 'NEA 호커 센터',
};

const ingredientKo: Record<string, string> = {
  peanut: '땅콩', noodles: '면', wheat_flour: '밀가루', soy_sauce: '간장', soybean: '대두', sesame: '참깨', vegetables: '채소',
  pasta: '파스타', tomato: '토마토', onion: '양파', garlic: '마늘', olive_oil: '올리브 오일', coffee: '커피', milk: '우유',
  vanilla: '바닐라', sugar: '설탕', bread: '빵', butter: '버터', yeast: '효모', salt: '소금', chicken: '닭고기', pork: '돼지고기',
  egg: '달걀', cream: '크림', beef: '소고기', fish: '생선', shrimp: '새우', rice: '쌀', wasabi: '와사비', chili_pepper: '고추',
  cheese: '치즈', crab: '게', octopus: '문어', scallion: '파', duck: '오리고기', red_bean: '팥', ginger: '생강', lamb: '양고기',
  yogurt: '요거트', miso: '미소 된장', cucumber: '오이', shiitake_mushroom: '표고버섯', mushroom: '버섯', tofu: '두부',
  curry_leaf: '커리 잎', water: '물', black_eyed_pea: '동부콩', teff: '테프', lentil: '렌틸콩', olive: '올리브', potato: '감자',
  corn: '옥수수', avocado: '아보카도', lime: '라임', chickpea: '병아리콩', eggplant: '가지', fish_sauce: '피시 소스',
  lemongrass: '레몬그라스', beans: '콩', coconut: '코코넛', vinegar: '식초', tamarind: '타마린드',
  // allergen groups
  peanuts: '땅콩', gluten: '글루텐', soy: '대두', seeds: '씨앗류', dairy: '유제품', eggs: '달걀', meat: '육류', shellfish: '갑각류·조개류',
  tree_nuts: '견과류',
};

const pick = (map: Record<string, string>, value: string, lang: Lang) => lang === 'ko' ? map[value] ?? value : value;

export const cityName = (city: string, lang: Lang) => pick(cityKo, city, lang);

export function areaName(area: string, lang: Lang): string {
  if (lang !== 'ko') return area;
  return areaKo[area] ?? area.split(' ').map(word => areaWordKo[word] ?? word).join(' ');
}

/** The grey category line under a venue name, including the hawker centre "N stalls · known for" form. */
export function cuisineName(cuisine: string, lang: Lang): string {
  if (lang !== 'ko') return cuisine;
  return cuisine.split(' · ').map(part => {
    const stalls = part.match(/^(\d+) cooked-food stalls$/);
    if (stalls) return `조리 음식 점포 ${stalls[1]}곳`;
    const known = part.match(/^known for (.+)$/);
    if (known) return `대표 메뉴: ${known[1].split(', ').map(food => hawkerFoodKo[food] ?? food).join(', ')}`;
    return cuisineKo[part] ?? part;
  }).join(' · ');
}

/** Real menu names and the "Typical <cuisine> dishes" estimates. */
export function menuName(name: string, lang: Lang): string {
  if (lang !== 'ko') return name;
  const typical = name.match(/^Typical (.+) dishes$/);
  return typical ? `${cuisineKo[typical[1]] ?? typical[1]} 대표 메뉴` : menuKo[name] ?? name;
}

export const designationName = (designation: string, lang: Lang) => pick(designationKo, designation, lang);
export const ingredientName = (slug: string, lang: Lang) => lang === 'ko' ? ingredientKo[slug] ?? slug.replace(/_/g, ' ') : slug.replace(/_/g, ' ');

/** Keep signature-brand badges country-free across cities. */
export const brandTierName = (tier: 'iconic' | 'local' | 'global', _country: string, lang: Lang) =>
  tier === 'iconic' ? (lang === 'ko' ? '아이코닉' : 'Iconic')
    : tier === 'local' ? (lang === 'ko' ? '현지 체인' : 'Local chain') : (lang === 'ko' ? '글로벌 체인' : 'Global chain');

/** Korean area and category words for a venue, so Korean search terms find it too. */
export const koreanSearchText = (venue: { area: string; cuisine?: string; kind: string; city: string }) =>
  `${cityName(venue.city, 'ko')} ${areaName(venue.area, 'ko')} ${cuisineName(venue.cuisine ?? venue.kind, 'ko')}`;
