"""Rebuilds src/data/seoulExemplaryVenues.ts from Seoul Open Data Plaza (data.seoul.go.kr).

Usage: python3 scripts/import-seoul-exemplary.py [cache_dir]
Source: the 25 district "모범음식점 지정 현황" sheets, minus any licence whose latest entry in the district
"모범음식점 취소 현황" sheet is newer than its designation. Downloads use the site's public sheet export, no key.
IDs are sel-ex-<licence number> and must stay stable across re-imports. Cuisine is inferred from the name,
then the listed main dish, then the licence category; it is an estimate, like the single menu.
"""
import json, os, re, sys, time, html, urllib.request, urllib.parse, datetime, collections

CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/seoul/cache'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SITE = 'https://data.seoul.go.kr'
UA = {'User-Agent': 'Mozilla/5.0 (taste-profile-import)'}
# district: (designation sheet, cancellation sheet or None, romanized area)
DISTRICTS = {
    '종로구': ('OA-9832', 'OA-9850', 'Jongno-gu'), '중구': ('OA-10217', 'OA-10235', 'Jung-gu'), '용산구': ('OA-11218', 'OA-11236', 'Yongsan-gu'),
    '성동구': ('OA-10756', 'OA-10774', 'Seongdong-gu'), '광진구': ('OA-9909', 'OA-9927', 'Gwangjin-gu'), '동대문구': ('OA-10371', 'OA-10389', 'Dongdaemun-gu'),
    '중랑구': ('OA-10294', 'OA-10312', 'Jungnang-gu'), '성북구': ('OA-11141', 'OA-11159', 'Seongbuk-gu'), '강북구': ('OA-10910', 'OA-10928', 'Gangbuk-gu'),
    '도봉구': ('OA-10063', 'OA-10081', 'Dobong-gu'), '노원구': ('OA-10987', 'OA-11005', 'Nowon-gu'), '은평구': ('OA-10525', 'OA-10543', 'Eunpyeong-gu'),
    '서대문구': ('OA-2303', 'OA-2379', 'Seodaemun-gu'), '마포구': ('OA-11372', None, 'Mapo-gu'), '양천구': ('OA-10833', 'OA-10851', 'Yangcheon-gu'),
    '강서구': ('OA-9986', 'OA-10004', 'Gangseo-gu'), '구로구': ('OA-2294', 'OA-2329', 'Guro-gu'), '금천구': ('OA-10140', 'OA-10158', 'Geumcheon-gu'),
    '영등포구': ('OA-10448', 'OA-10466', 'Yeongdeungpo-gu'), '동작구': ('OA-10602', 'OA-10620', 'Dongjak-gu'), '관악구': ('OA-11526', 'OA-11544', 'Gwanak-gu'),
    '서초구': ('OA-11064', 'OA-11082', 'Seocho-gu'), '강남구': ('OA-11295', 'OA-11313', 'Gangnam-gu'), '송파구': ('OA-11449', 'OA-11467', 'Songpa-gu'),
    '강동구': ('OA-10679', 'OA-10697', 'Gangdong-gu'),
}

def sheet(oa):
    p = f'{CACHE}/{oa}.json'
    if not os.path.exists(p):
        ref = f'{SITE}/dataList/{oa}/S/1/datasetView.do'
        page = urllib.request.urlopen(urllib.request.Request(f'{SITE}/dataList/sheetView.do?infId={oa}',
            data=urllib.parse.urlencode({'infId': oa, 'srvType': 'S', 'serviceKind': 1}).encode(),
            headers={**UA, 'Referer': ref, 'X-Requested-With': 'XMLHttpRequest'}), timeout=60).read().decode('utf-8', 'replace')
        form = {k: html.unescape(v) for k, v in re.findall(r'<input type="hidden" name="(\w+)"[^>]*value="([^"]*)"', page)}
        form.update({'filterCol': '필터선택', 'txtFilter': ''})
        body = urllib.request.urlopen(urllib.request.Request('https://datafile.seoul.go.kr/bigfile/iot/sheet/json/download.do',
            data=urllib.parse.urlencode(form).encode(), headers={**UA, 'Referer': ref}), timeout=180).read()
        json.loads(body.decode('utf-8'))['DATA']  # fail loudly on an error page
        open(p, 'wb').write(body); time.sleep(0.4)
    return json.load(open(p, encoding='utf-8'))['DATA']

# --- Revised Romanization of Korean (pronunciation-based, NIKL 2000) ---
INI = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h']
VOW = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i']
FIN = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
REP = {**dict.fromkeys('ㄱㄲㅋㄳㄺ', 'k'), **dict.fromkeys('ㄴㄵㄶ', 'n'), **dict.fromkeys('ㄷㅅㅆㅈㅊㅌㅎ', 't'), **dict.fromkeys('ㄹㄼㄽㄾㅀ', 'l'),
       **dict.fromkeys('ㅁㄻ', 'm'), **dict.fromkeys('ㅂㅍㅄㄿ', 'p'), 'ㅇ': 'ng', '': ''}
# final consonant carried over to a following vowel: (what stays, what moves)
LINK = {'ㄱ': ('', 'g'), 'ㄲ': ('', 'kk'), 'ㅋ': ('', 'k'), 'ㄴ': ('', 'n'), 'ㄷ': ('', 'd'), 'ㅌ': ('', 't'), 'ㅅ': ('', 's'), 'ㅆ': ('', 'ss'),
        'ㅈ': ('', 'j'), 'ㅊ': ('', 'ch'), 'ㅂ': ('', 'b'), 'ㅍ': ('', 'p'), 'ㄹ': ('', 'r'), 'ㅁ': ('', 'm'), 'ㅇ': ('ng', ''), 'ㅎ': ('', ''),
        'ㄳ': ('k', 's'), 'ㄵ': ('n', 'j'), 'ㄶ': ('', 'n'), 'ㄺ': ('l', 'g'), 'ㄻ': ('l', 'm'), 'ㄼ': ('l', 'b'), 'ㄽ': ('l', 's'),
        'ㄾ': ('l', 't'), 'ㄿ': ('l', 'p'), 'ㅀ': ('', 'r'), 'ㅄ': ('p', 's')}
NASAL = {'k': 'ng', 't': 'n', 'p': 'm'}

def romanize_run(run):
    syl = [((ord(c) - 0xAC00) // 588, ((ord(c) - 0xAC00) % 588) // 28, (ord(c) - 0xAC00) % 28) for c in run]
    out = ''
    for i, (ini, vow, fin) in enumerate(syl):
        onset = INI[ini]
        if i:
            pf = FIN[syl[i - 1][2]]; rep = REP[pf]
            if ini == 11 and pf: onset = LINK[pf][1]          # liaison
            elif ini == 5: onset = 'l' if rep in ('n', 'l') else ('n' if rep else 'r')  # ㄹ after a consonant
        out += onset + VOW[vow]
        f = FIN[fin]
        if not f: continue
        rep = REP[f]
        if i + 1 < len(syl):
            ni = syl[i + 1][0]
            if ni == 11: rep = LINK[f][0]
            elif ni in (2, 6): rep = 'l' if rep == 'l' and ni == 2 else NASAL.get(rep, rep)  # nasalization
            elif ni == 5: rep = 'l' if rep in ('n', 'l') else NASAL.get(rep, rep)
            if ni == 2 and REP[f] == 'l': pass
        out += rep
    return re.sub(r'ln', 'll', out)

def english_name(name):
    latin = re.search(r'\(([A-Za-z][A-Za-z0-9 &\'.\-]+)\)', name)
    if latin and re.search(r'[가-힣]', name): return latin.group(1).strip()
    text = re.sub(r'[가-힣]+', lambda m: romanize_run(m.group(0)), name)
    text = re.sub(r'\s+', ' ', text).strip()
    return re.sub(r'(^|[\s(&/\-])([a-z])', lambda m: m.group(1) + m.group(2).upper(), text)

def clean_name(name):
    name = re.sub(r'\(\s*(주|유|합)\s*\)|㈜', '', name or '')
    name = name.replace('·', ' ').replace('＆', '&').replace('×', ' x ').replace('？', '').replace('Ⅱ', '2')
    name = re.sub(r'\(\s*\)', '', re.sub(r'[\u4e00-\u9fff\uf900-\ufaff]+', '', name))  # hanja glosses repeat the Hangul
    return re.sub(r'\s+', ' ', name).strip(' ,')

def clean_address(addr):
    addr = re.sub(r'[()]', '', re.sub(r'\([^()]*\)', '', addr or '')).replace('서울특별시', '서울')
    return re.sub(r'\s*,\s*$', '', re.sub(r'\s+', ' ', addr)).strip(' ,')

# First match wins; soup words sit before grill words so 갈비탕 is not read as 갈비.
RULES = [
    ('vietnamese', r'쌀국수|베트남|월남'), ('thai', r'태국|타이|팟타이'), ('indian', r'인도|커리|카레|탄두리'), ('friedchicken', r'멕시카나'), ('mexican', r'타코|멕시코|멕시칸|부리또'),
    ('pizza', r'피자'), ('italian', r'파스타|스파게티|이탈리|이태리|리조또'), ('katsu', r'돈까스|돈가스|돈카츠|카츠'), ('ramen', r'라멘|우동|소바'),
    ('shabu', r'샤브|샤부'), ('buffet', r'뷔페|부페'),
    ('chinese', r'자장|짜장|짬뽕|탕수육|중화|중국|반점|양꼬치|마라|훠궈|딤섬|북경|중식'),
    ('stew', r'아구|아귀|해물|매운탕|낙지|쭈꾸미|주꾸미|꽃게|대게|킹크랩|조개|대구탕|동태|생태|알탕|꼬막|복어|복지리|복집|복국|복요리|복매운탕'),
    ('japanese', r'초밥|스시|참치|횟집|생선회|활어|일식|사시미|회정식|회덮밥|물회|모듬회|이자카야|회$|회[, ]'),
    ('eel', r'장어|생선구이|굴비|고등어|갈치|조기'),
    ('jokbal', r'족발|보쌈'), ('duck', r'오리'), ('dak', r'닭갈비|찜닭|닭한마리|백숙|닭볶음|닭도리|닭발'), ('friedchicken', r'치킨|통닭'),
    ('soup', r'설렁탕|설농탕|곰탕|갈비탕|삼계탕|추어탕|감자탕|해장국|순대|국밥|찌개|부대|순두부|육개장|도가니|북어|우거지|선지|전골|탕$|탕[, ]'),
    ('noodle', r'칼국수|냉면|막국수|국수|만두|수제비|밀면|면옥|메밀|면류'),
    ('bbq', r'삼겹|갈비|등심|한우|(?<!물)고기|구이|불고기|곱창|막창|숯불|식육|목살|정육|소금구이|화로|가든|육회|차돌|대패|안심|꽃살'),
    ('bunsik', r'김밥|떡볶이|분식|라면|토스트'),
    ('table', r'한정식|쌈밥|백반|비빔밥|보리밥|곤드레|밥상|정식|가정식|죽$|죽[, ]|두부'),
    ('burger', r'버거'), ('western', r'스테이크|레스토랑|양식|함박|스테이크'), ('bakery', r'베이커리|제과'), ('cafe', r'카페|커피'),
]
RULES = [(k, re.compile(p)) for k, p in RULES]
CATEGORY = {'한식': 'table', '일식': 'japanese', '중국식': 'chinese', '경양식': 'western', '분식': 'bunsik', '식육(숯불구이)': 'bbq', '호프/통닭': 'friedchicken',
            '횟집': 'japanese', '뷔페식': 'buffet', '복어취급': 'stew', '탕류(보신용)': 'soup', '냉면집': 'noodle', '패밀리레스트랑': 'western'}

def profile_of(name, dish, category):
    for text in (name, dish or ''):
        for key, rx in RULES:
            if rx.search(text): return key
    return CATEGORY.get(category or '', 'mixed')

def existing_seoul_names():
    src = open(os.path.join(ROOT, 'src/data/importedVenues.ts'), encoding='utf-8').read()
    return {(re.sub(r'\s', '', m.group(2) or m.group(1)), m.group(3)) for m in re.finditer(r'^\s*\["[^"]+", "([^"]*)", (?:"([^"]*)"|null), "Seoul", "([^"]*)"', src, re.M)}

def build():
    os.makedirs(CACHE, exist_ok=True)
    known, areas, sources, rows, stats = existing_seoul_names(), [], [], {}, collections.Counter()
    for gu, (designated, cancelled, area) in DISTRICTS.items():
        areas.append(area); sources.append(designated)
        revoked = collections.defaultdict(str)
        for r in (sheet(cancelled) if cancelled else []):
            no = (r.get('perm_nt_no') or '').strip()
            revoked[no] = max(revoked[no], (r.get('asgn_cancel_ymd') or '').strip())
        for r in sheet(designated):
            no, name = (r.get('perm_nt_no') or '').strip(), clean_name(r.get('upso_nm'))
            address = clean_address(r.get('site_addr_rd') or r.get('site_addr'))
            day = (r.get('asgn_ymd') or '').strip()
            if not no or not name or not address: stats['incomplete'] += 1; continue
            if revoked[no] >= day and revoked[no]: stats['revoked'] += 1; continue
            if (re.sub(r'\s', '', name), area) in known: stats['already listed'] += 1; continue
            if no in rows and rows[no][0] >= day: stats['older duplicate'] += 1; continue
            english = english_name(name)
            if re.search(r'[^\x20-\x7e]', english): stats['unromanizable'] += 1; print('skip', name); continue
            rows[no] = (day, [no, english, None if english == name else name, len(areas) - 1, address,
                              profile_of(name, r.get('main_edf'), r.get('snt_uptae_nm'))])
    out = [row for _, row in sorted(rows.values(), key=lambda x: x[1][0])]
    return areas, sources, out, stats

HEADER = '''// Generated by scripts/import-seoul-exemplary.py from Seoul Open Data Plaza (data.seoul.go.kr): the 25 district
// "모범음식점 지정 현황" sheets, minus licences whose designation was later cancelled. Names and addresses are real;
// English names are Revised Romanization. Cuisine is inferred from the name, main dish or licence category and the
// single menu is a cuisine-level editorial estimate. Rows are a JSON string so the list stays cheap to parse.
import type { Venue, VenueMenu } from './venues';
import { profiles as baseProfiles } from './importedVenues';

type Profile = Omit<VenueMenu, 'name' | 'estimated'> & { label: string };
export const profiles: Record<string, Profile> = {
  ...baseProfiles,
  bunsik: { label: 'Korean street food', taste: { sweet: 4, sour: 2, rich: 5, bitter: 0, salty: 6, spicy: 6, umami: 6 }, ingredients: ['rice', 'wheat_flour', 'fish', 'egg', 'chili_pepper', 'soy_sauce', 'soybean', 'sesame'], allergens: ['gluten', 'fish', 'eggs', 'soy', 'seeds'], diet: 'all-good' },
  shabu: { label: 'Shabu-shabu', taste: { sweet: 2, sour: 2, rich: 4, bitter: 0, salty: 5, spicy: 2, umami: 8 }, ingredients: ['beef', 'vegetables', 'mushroom', 'noodles', 'wheat_flour', 'soy_sauce', 'soybean'], allergens: ['meat', 'gluten', 'soy'], diet: 'all-good' },
  dak: { label: 'Korean chicken', taste: { sweet: 4, sour: 1, rich: 6, bitter: 0, salty: 6, spicy: 6, umami: 7 }, ingredients: ['chicken', 'chili_pepper', 'garlic', 'onion', 'soy_sauce', 'soybean', 'rice'], allergens: ['meat', 'soy'], diet: 'all-good' },
  eel: { label: 'Grilled eel & fish', taste: { sweet: 4, sour: 1, rich: 7, bitter: 0, salty: 6, spicy: 2, umami: 8 }, ingredients: ['fish', 'soy_sauce', 'soybean', 'sugar', 'ginger', 'rice'], allergens: ['fish', 'soy'], diet: 'all-good' },
  western: { label: 'Western', taste: { sweet: 3, sour: 3, rich: 7, bitter: 1, salty: 5, spicy: 1, umami: 6 }, ingredients: ['beef', 'pasta', 'wheat_flour', 'butter', 'cream', 'cheese', 'egg'], allergens: ['meat', 'gluten', 'dairy', 'eggs'], diet: 'all-good' },
  buffet: { ...baseProfiles.mixed, label: 'Buffet' },
};
// The cuisine line shown for a profile when it differs from the profile's menu label.
export const cuisines: Record<string, string> = { mixed: 'Restaurant', burger: 'Burgers & grill' };
'''
FOOTER = '''
const menus = Object.fromEntries(Object.entries(profiles).map(([key, { label, ...p }]) => [key, [{ ...p, name: `Typical ${label} dishes`, estimated: true }]]));
export const seoulExemplaryVenues: Venue[] = rows.map(([id, name, localName, area, address, profile]) => ({
  id: `sel-ex-${id}`, name, localName: localName ?? undefined, city: 'Seoul', area: areas[area], kind: 'Restaurant', address,
  cuisine: cuisines[profile] ?? profiles[profile].label, designation: 'Exemplary Restaurant',
  source: `https://data.seoul.go.kr/dataList/${sources[area]}/S/1/datasetView.do`, checkedAt: '__DATE__', estimated: true, menus: menus[profile],
}));
'''

if __name__ == '__main__':
    areas, sources, rows, stats = build()
    body = (HEADER + f'\nconst areas: string[] = {json.dumps(areas)};\nconst sources: string[] = {json.dumps(sources)};\n'
            + 'type Row = [id: string, name: string, localName: string | null, area: number, address: string, profile: string];\n'
            + 'const rows: Row[] = JSON.parse(' + json.dumps(json.dumps(rows, ensure_ascii=False, separators=(',', ':')), ensure_ascii=False) + ');\n'
            + FOOTER.replace('__DATE__', datetime.date.today().isoformat()))
    open(os.path.join(ROOT, 'src/data/seoulExemplaryVenues.ts'), 'w', encoding='utf-8').write(body)
    print(len(rows), 'venues', dict(stats))
    print(collections.Counter(r[5] for r in rows).most_common())
