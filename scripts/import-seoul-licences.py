"""Seoul food licence registers (Seoul Open Data Plaza LOCALDATA): 일반음식점, 휴게음식점, 제과점.

Needs the SEOUL_OPENAPI_KEY secret (data.seoul.go.kr 인증키). The key is never printed or written to disk.
  python3 scripts/import-seoul-licences.py fetch    # download all three registers, keep places still trading (resumable)
  python3 scripts/import-seoul-licences.py report   # counts by register, licence category and district
  python3 scripts/import-seoul-licences.py build [--services general,rest,bakery] [--uptae REGEX] [--districts 종로구,중구] [--max N]
The cafés and bakeries now in the app come from (fetch and build both take --services):
  python3 scripts/import-seoul-licences.py build --services rest,bakery --uptae "$CAFES" --max 25000
  with CAFES='커피숍|다방|전통찻집|까페|떡카페|아이스크림|과자점|제과점영업'
build always drops the worldwide mega chains in GLOBAL_CHAINS (the user's decision: a map already finds them) and
shops that only hold a café licence (NOT_VENUE_NAMES). Smaller foreign chains stay and are tagged in src/lib/brands.ts.
build rewrites src/data/seoulLicenceVenues.ts and refuses selections above --max, because the list ships inside the
app and every Seoul visitor downloads it. IDs are sel-lic-<licence number> and must stay stable across re-imports.
Names, cuisine and romanization reuse the rules of import-seoul-exemplary.py; cuisine stays an estimate.
"""
import argparse, collections, concurrent.futures, datetime, importlib.util, json, os, re, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
OUT = os.path.join(ROOT, 'src/data/seoulLicenceVenues.ts')
_spec = importlib.util.spec_from_file_location('seoul_exemplary', os.path.join(HERE, 'import-seoul-exemplary.py'))
ex = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(ex)

API = 'http://openapi.seoul.go.kr:8088'
PAGE = 1000  # the API's maximum rows per request
# key: (API service, Korean name, dataset page id on data.seoul.go.kr)
SERVICES = {'general': ('LOCALDATA_072404', '일반음식점', 'OA-16094'), 'rest': ('LOCALDATA_072405', '휴게음식점', 'OA-16095'),
            'bakery': ('LOCALDATA_072218', '제과점', 'OA-16084')}
KEEP = ('MGTNO', 'OPNSFTEAMCODE', 'BPLCNM', 'RDNWHLADDR', 'SITEWHLADDR', 'UPTAENM', 'APVPERMYMD')
DISTRICTS = list(ex.DISTRICTS)  # district office codes run 3000000 (종로구) to 3240000 (강동구) in this order
AREAS = [v[2] for v in ex.DISTRICTS.values()]
# Licence categories that are not places a visitor walks into to eat.
NOT_VENUES = re.compile(r'편의점|출장조리|이동조리|푸드트럭|키즈카페|감성주점')
CATEGORY = {**ex.CATEGORY, '커피숍': 'cafe', '다방': 'cafe', '전통찻집': 'cafe', '까페': 'cafe', '패스트푸드': 'burger', '제과점영업': 'bakery',
            '과자점': 'bakery', '아이스크림': 'dessert', '떡카페': 'dessert', '통닭(치킨)': 'friedchicken', '김밥(도시락)': 'bunsik'}
CAFE_KINDS = {'cafe', 'bakery', 'dessert'}
CAFE_UPTAE = re.compile(r'커피숍|다방|전통찻집|까페|떡카페|아이스크림|과자점|제과점영업')
# Matched against the name with spaces removed. Worldwide mega chains are left out of the app altogether.
GLOBAL_CHAINS = re.compile(r'스타벅스|STARBUCKS|커피빈|던킨|[배베]스킨라빈스|크리스피크림|파스쿠찌|^공차|[xX]공차|맥도날드|버거킹|[서써]브웨이|KFC|케이에프씨')
# Convenience stores, gyms and game rooms that hold a café licence for a coffee counter.
NOT_VENUE_NAMES = re.compile(r'세븐일레븐|GS25|지에스25|이마트24|^CU|씨유|PC방|피씨방|피트니스|짐박스|스크린|당구장|노래연습|노래방|코인노래', re.I)
BAKERY_NAME = re.compile(r'베이커리|제과|과자점|빵|브레드|브래드|베이글|도넛|도너츠|블랑제리|파리바게|뚜레쥬르|bakery|boulangerie', re.I)
DESSERT_NAME = re.compile(r'디저트|케이크|케익|요거트|요아정|젤라또|젤라토|아이스크림|빙수|설빙|와플|마카롱|쿠키|타르트|초콜릿|초콜렛|고디바|호두과자|호도|떡|dessert|cake', re.I)


def cafe_profile(register, category, shop):
    """Café-licence places: the restaurant name rules misread them (가든, 회, 구이), so only these three kinds apply."""
    if BAKERY_NAME.search(shop): return 'bakery'
    if DESSERT_NAME.search(shop) or re.search(r'아이스크림|떡카페', category): return 'dessert'
    return 'bakery' if register == 'bakery' or category == '과자점' else 'cafe'


def call(key, service, start, end, tries=4):
    for attempt in range(tries):
        try:
            body = json.load(urllib.request.urlopen(f'{API}/{key}/json/{service}/{start}/{end}/', timeout=90))
        except Exception as e:  # never echo the URL: it contains the key
            if attempt == tries - 1: raise SystemExit(f'{service} {start}-{end}: request failed ({type(e).__name__})')
            time.sleep(2 * (attempt + 1)); continue
        if service in body: return body[service]
        result = body.get('RESULT', {})
        if result.get('CODE') == 'INFO-200': return {'list_total_count': 0, 'row': []}  # no rows in this range
        raise SystemExit(f"{service}: {result.get('CODE')} {result.get('MESSAGE')}")


def fetch(cache, services):
    key = os.environ.get('SEOUL_OPENAPI_KEY', '').strip()
    if not key: raise SystemExit('SEOUL_OPENAPI_KEY is not set: add the Seoul Open Data Plaza key as a project secret first.')
    for name in services:
        service, label, _ = SERVICES[name]
        folder = os.path.join(cache, name); os.makedirs(folder, exist_ok=True)
        total = call(key, service, 1, 1)['list_total_count']
        open(os.path.join(folder, 'total'), 'w').write(str(total))
        starts = [s for s in range(1, total + 1, PAGE) if not os.path.exists(os.path.join(folder, f'{s:07d}.json'))]
        print(f'{label}: {total} licences, {len(starts)} pages to download', flush=True)

        def page(start):
            rows = call(key, service, start, min(start + PAGE - 1, total))['row']
            trading = [{k: (r.get(k) or '').strip() for k in KEEP} for r in rows if r.get('TRDSTATEGBN') == '01']
            tmp = os.path.join(folder, f'{start:07d}.tmp')
            json.dump(trading, open(tmp, 'w', encoding='utf-8'), ensure_ascii=False)
            os.replace(tmp, os.path.join(folder, f'{start:07d}.json'))
        with concurrent.futures.ThreadPoolExecutor(4) as pool:
            for i, _ in enumerate(pool.map(page, starts), 1):
                if i % 50 == 0: print(f'  {label}: {i}/{len(starts)} pages', flush=True)
    print('done; run "report" next')


def load(cache, services=tuple(SERVICES)):
    """Trading licences per register, de-duplicated by licence number (pages can shift while downloading)."""
    out = {}
    for name in services:
        folder = os.path.join(cache, name)
        if not os.path.exists(os.path.join(folder, 'total')): raise SystemExit(f'no download for {name}: run "fetch" first')
        total = int(open(os.path.join(folder, 'total')).read())
        missing = [s for s in range(1, total + 1, PAGE) if not os.path.exists(os.path.join(folder, f'{s:07d}.json'))]
        if missing: raise SystemExit(f'{name}: {len(missing)} pages still missing: run "fetch" again')
        rows = {}
        for f in sorted(os.listdir(folder)):
            if f.endswith('.json'):
                for r in json.load(open(os.path.join(folder, f), encoding='utf-8')): rows[r['MGTNO']] = r
        out[name] = list(rows.values())
    return out


def district(r):
    code = r['OPNSFTEAMCODE']
    i = (int(code) - 3000000) // 10000 if code.isdigit() else -1
    return i if 0 <= i < len(DISTRICTS) and int(code) % 10000 == 0 else None


def report(cache, services):
    data = load(cache, services)
    for name, rows in data.items():
        venues = [r for r in rows if not NOT_VENUES.search(r['UPTAENM'])]
        print(f'\n== {SERVICES[name][1]}: {len(rows)} trading, {len(venues)} after dropping 편의점/출장조리/이동조리/푸드트럭/키즈카페/감성주점')
        print('  by category:', ', '.join(f'{k or "(none)"} {n}' for k, n in collections.Counter(r['UPTAENM'] for r in rows).most_common(25)))
        print('  by district:', ', '.join(f'{DISTRICTS[d] if d is not None else "?"} {n}' for d, n in collections.Counter(district(r) for r in venues).most_common()))
    print(f'\ntotal trading: {sum(len(r) for r in data.values())}')


def already_listed():
    src = open(os.path.join(ROOT, 'src/data/seoulExemplaryVenues.ts'), encoding='utf-8').read()
    rows = json.loads(json.loads(re.search(r'JSON\.parse\((".*")\);', src).group(1)))
    return {r[0] for r in rows}, {(re.sub(r'\s', '', r[2] or r[1]), AREAS[r[3]]) for r in rows} | ex.existing_seoul_names()


def select(data, services, uptae=None, districts=None):
    licences, names = already_listed()
    rows, stats = [], collections.Counter()
    for name in services:
        for r in data[name]:
            d, cat = district(r), r['UPTAENM']
            shop, address = ex.clean_name(r['BPLCNM']), ex.clean_address(r['RDNWHLADDR'] or r['SITEWHLADDR'])
            if NOT_VENUES.search(cat) or NOT_VENUE_NAMES.search(shop): stats['not a venue'] += 1; continue
            if GLOBAL_CHAINS.search(re.sub(r'\s', '', shop)): stats['global mega chain'] += 1; continue
            if uptae and not re.search(uptae, cat): stats['other category'] += 1; continue
            if d is None or not shop or not address: stats['incomplete'] += 1; continue
            if districts and DISTRICTS[d] not in districts: stats['other district'] += 1; continue
            if r['MGTNO'] in licences or (re.sub(r'\s', '', shop), AREAS[d]) in names: stats['already listed'] += 1; continue
            english = ex.english_name(shop)
            if re.search(r'[^\x20-\x7e]', english): stats['unromanizable'] += 1; continue
            profile = (cafe_profile(name, cat, shop) if name == 'bakery' or CAFE_UPTAE.search(cat)
                       else next((k for k, rx in ex.RULES if rx.search(shop)), CATEGORY.get(cat, 'mixed')))
            prefix = f'서울 {DISTRICTS[d]} '  # nearly every address repeats its district: store the rest, '=' marks a full address
            address = address[len(prefix):] if address.startswith(prefix) else '=' + address
            rows.append([r['MGTNO'], english, None if english == shop else shop, d, address, profile, list(SERVICES).index(name)])
    return sorted(rows, key=lambda x: x[0]), stats


HEADER = '''// Generated by scripts/import-seoul-licences.py from the Seoul Open Data Plaza licence registers (data.seoul.go.kr):
// 일반음식점, 휴게음식점 and 제과점 that are still trading. Names and addresses are real; English names are Revised
// Romanization. Cuisine is inferred from the name or licence category and the single menu is a cuisine-level
// editorial estimate. A licence is not a recommendation or an award. Rows are a JSON string so parsing stays cheap.
import type { Venue } from './venues';
import { profiles, cuisines } from './seoulExemplaryVenues';
'''
FOOTER = '''
const menus = Object.fromEntries(Object.entries(profiles).map(([key, { label, ...p }]) => [key, [{ ...p, name: `Typical ${label} dishes`, estimated: true }]]));
export const seoulLicenceVenues: Venue[] = rows.map(([id, name, localName, area, address, profile, register]) => ({
  id: `sel-lic-${id}`, name, localName: localName ?? undefined, city: 'Seoul', area: areas[area], kind: cafeKinds.includes(profile) ? 'Café' : 'Restaurant',
  address: address.startsWith('=') ? address.slice(1) : `서울 ${districts[area]} ${address}`,
  cuisine: cuisines[profile] ?? profiles[profile].label,
  source: `https://data.seoul.go.kr/dataList/${sources[register]}/S/1/datasetView.do`, checkedAt: '__DATE__', estimated: true, menus: menus[profile],
}));
'''


def write(rows):
    body = (HEADER + f'\nconst areas: string[] = {json.dumps(AREAS)};\nconst sources: string[] = {json.dumps([s[2] for s in SERVICES.values()])};\n'
            + f'const districts: string[] = {json.dumps(DISTRICTS, ensure_ascii=False)};\n'
            + f'const cafeKinds: string[] = {json.dumps(sorted(CAFE_KINDS))};\n'
            + 'type Row = [id: string, name: string, localName: string | null, area: number, address: string, profile: string, register: number];\n'
            + 'const rows: Row[] = JSON.parse(' + json.dumps(json.dumps(rows, ensure_ascii=False, separators=(',', ':')), ensure_ascii=False) + ');\n'
            + FOOTER.replace('__DATE__', datetime.date.today().isoformat()))
    open(OUT, 'w', encoding='utf-8').write(body)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('command', choices=['fetch', 'report', 'build'])
    ap.add_argument('--cache', default='/tmp/seoul/licences')
    ap.add_argument('--services', default='general,rest,bakery')
    ap.add_argument('--uptae', help='regex on the licence category (업태), e.g. "커피숍|제과점영업"')
    ap.add_argument('--districts', help='comma-separated district names, e.g. 종로구,중구')
    ap.add_argument('--max', type=int, default=8000, help='largest list allowed into the app file')
    a = ap.parse_args()
    services = [s for s in a.services.split(',') if s in SERVICES]
    if a.command == 'fetch': fetch(a.cache, services)
    elif a.command == 'report': report(a.cache, services)
    else:
        rows, stats = select(load(a.cache, services), services, a.uptae, set(a.districts.split(',')) if a.districts else None)
        print(len(rows), 'places selected', dict(stats))
        print(collections.Counter(r[5] for r in rows).most_common())
        if len(rows) > a.max:
            raise SystemExit(f'{len(rows)} places is above --max {a.max}: nothing written. Narrow with --services, --uptae or --districts.')
        write(rows)
        print('wrote', os.path.relpath(OUT, ROOT))
