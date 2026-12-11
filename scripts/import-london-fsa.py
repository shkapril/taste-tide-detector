"""Rebuilds src/data/londonFsaVenues.ts from the FSA open ratings API.

Usage: python3 scripts/import-london-fsa.py [cache_dir]
Every food-service business in the 33 London authorities with hygiene rating 4-5,
or rating 3 where food handling or cleanliness is Good and the other is
Generally satisfactory. Cuisine is inferred from the name, else from the FSA
business type. IDs are fsa-<FHRSID> and must stay stable across re-imports.
"""
import json, os, re, sys, time, urllib.request, datetime, collections

CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/fsa'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
API = 'https://api.ratings.food.gov.uk'
H = {'x-api-version': '2', 'accept': 'application/json', 'user-agent': 'taste-profile-import'}
TYPES = (1, 7843, 7844)  # Restaurant/Cafe/Canteen, Pub/bar/nightclub, Takeaway/sandwich shop

def get(url):
    for i in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=120) as r:
                return json.load(r)
        except Exception as e:
            time.sleep(3 * (i + 1))
    raise SystemExit('failed ' + url)

def load():
    os.makedirs(CACHE, exist_ok=True)
    ap = f'{CACHE}/authorities.json'
    if not os.path.exists(ap):
        json.dump([a for a in get(f'{API}/Authorities')['authorities'] if a.get('RegionName') == 'London'], open(ap, 'w'))
    out = []
    for a in json.load(open(ap)):
        for bt in TYPES:
            p = f"{CACHE}/{a['LocalAuthorityId']}_{bt}.json"
            if not os.path.exists(p):
                rows, page = [], 1
                while True:
                    d = get(f"{API}/Establishments?localAuthorityId={a['LocalAuthorityId']}&businessTypeId={bt}&pageSize=2000&pageNumber={page}")
                    rows += d['establishments']
                    if page >= d['meta']['totalPages']: break
                    page += 1
                json.dump(rows, open(p, 'w'))
            out += json.load(open(p))
    return out

AREA = {'City of London Corporation': 'City of London', 'Kingston-Upon-Thames': 'Kingston upon Thames', 'Richmond-Upon-Thames': 'Richmond upon Thames'}
# Not places a visitor can eat at.
EXCLUDE = re.compile(r"\b(canteen|staff|school|academy|college|university|hospital|nursing|care home|day centre|nursery|church|catering|caterers?)\b")
# Approved worldwide mega chains are left out entirely; smaller foreign chains stay as Global chains.
EXCLUDED_CHAINS = re.compile(r"(\bstarbucks\b|^(the )?coffee bean\b|\bdunkin\b|^baskin[ -]?robbins\b|\bkrispy kreme\b|\b(caff[eè] )?pascucci\b|\bgong ?cha\b|\bmc ?donalds?\b|\bburger king\b|\bsubway\b|\b(kfc|kentucky fried chicken)\b)")
# First match wins: specific cuisines before generic café/pub words.
RULES = [
    ('vegan', r"vegan|plant[- ]based|vegetarian|veggie"),
    ('chocolate', r"chocolat|cocoa|godiva|lindt|leonidas|venchi"),
    ('fishchips', r"fish (&|and|n|'n'?) ?chip|fish bar|chippy|fisheries|fish ?& ?chicken"),
    ('pizza', r"pizz|domino|papa john"),
    ('friedchicken', r"chicken|chick\b|kfc|peri|nando|wings|popeyes|morley|\bpfc\b|dixy"),
    ('ramen', r"ramen|udon|\bsoba\b"),
    ('katsu', r"katsu"),
    ('japanese', r"sushi|japan|sashimi|izakaya|tokyo|wasabi|\bitsu\b|bento|teriyaki|yakitori|tempura"),
    ('bbq', r"korea|kimchi|bibimbap|seoul|\bgogi\b"),
    ('thai', r"thai|bangkok|siam\b"),
    ('vietnamese', r"viet|\bpho\b|banh mi|saigon|hanoi"),
    ('chinese', r"chinese|china|\bwok|dim sum|noodle|szechuan|sichuan|peking|canton|hong kong|dumpling|\bbao\b|oriental|dragon|mandarin|hot ?pot"),
    ('indian', r"india|curry|tandoor|masala|biryani|balti|spice|punjab|bengal|nepal|gurkha|dosa|\bchai\b|lahore|karahi|dishoom|bombay|delhi|tiffin|\bnaan|pakistan|lanka|kerala|\braj\b"),
    ('turkish', r"kebab|kebap|turkish|mangal|ocakbasi|\bmeze\b|istanbul|anatolia|doner"),
    ('middleeastern', r"leban|persian|shawarma|falafel|arab|syria|iraqi|afghan|morocc|beirut|damas|hummus|mezze"),
    ('greek', r"greek|souvlaki|gyros|athen|cypr|taverna"),
    ('italian', r"ital|pasta|trattoria|ristorante|osteria|napoli|\broma\b|sicil|carluccio|zizzi|prezzo|\bbella\b|spaghetti|toscana|venezia|lasagn|gnocchi"),
    ('spanish', r"tapas|spanish|iberic|espa[nñ]|bodega|paella"),
    ('mexican', r"mexic|taco|burrito|tortilla|cantina|wahaca|chipotle|quesadilla"),
    ('french', r"french|bistro|brasserie|\bc[oô]te\b|paris"),
    ('ethiopian', r"ethiop|eritre|habesha|injera|addis"),
    ('westafrican', r"nigeria|ghana|african|jollof|\bsuya\b|lagos|\bafro"),
    ('caribbean', r"caribbean|jamaic|\bjerk\b|trinidad|\broti\b"),
    ('burger', r"burger|mcdonald|five guys|steak|\bbbq\b|smokehouse|diner\b|byron"),
    ('dessert', r"gelat|ice ?cream|dessert|p[aâ]tisser|cake|waffle|cr[eê]pe|do(ugh)?nut|bubble tea|\bboba\b|\bcreams\b|kaspa|amorino"),
    ('bakery', r"baker|boulang|bagel|greggs|gail'?s|\bbread\b"),
    ('sandwich', r"sandwich|subway|pret a manger|\bdeli\b|delicatessen|baguette|panini|\bwraps?\b|salad"),
    ('cafe', r"caf[eé]|caff[eè]|coffee|costa|starbucks|\bnero\b|espresso|tea ?room|tea house|brunch|roaster"),
    ('british', r"\bpub\b|\barms\b|tavern|\binn\b|\bhead\b|\bales?\b|brew|wetherspoon|\btap\b|\bbar\b"),
]
RULES = [(k, re.compile(p)) for k, p in RULES]
FALLBACK = {1: 'mixed', 7843: 'british', 7844: 'takeaway'}
CAFE_KIND = {'cafe', 'dessert', 'chocolate', 'bakery', 'sandwich'}
# Display label per profile; unlisted profiles use their own label.
CUISINE = {'bbq': 'Korean', 'japanese': 'Japanese', 'turkish': 'Turkish', 'burger': 'Burgers & grill', 'dessert': 'Dessert & patisserie',
           'chocolate': 'Chocolate shop', 'ramen': 'Japanese noodles', 'katsu': 'Japanese', 'british': 'Pub & bar', 'mixed': 'Restaurant'}

def grade(e):
    rv, sc = e['RatingValue'], e.get('scores') or {}
    if rv in ('4', '5'): return rv
    if rv == '3' and {sc.get('Hygiene'), sc.get('Structural')} == {5, 10}:
        return 'h' if sc.get('Hygiene') == 5 else 'c'
    return None

def norm(s): return re.sub(r'[^a-z0-9]', '', s.lower())

def main():
    imported = open(f'{ROOT}/src/data/importedVenues.ts').read()
    curated = imported + open(f'{ROOT}/src/data/venues.ts').read()
    known = set(re.findall(r'"fsa-(\d+)"', imported))
    seen, areas, rows, stats = set(), [], [], collections.Counter()
    for e in load():
        g = grade(e)
        if not g: continue
        name = ' '.join(e['BusinessName'].split())
        lines = [x.strip() for x in (e['AddressLine1'], e['AddressLine2'], e['AddressLine3'], e['AddressLine4'], e['PostCode']) if x and x.strip()]
        if not name or not e['PostCode'] or len(lines) < 2: stats['no address'] += 1; continue
        low = name.lower()
        if EXCLUDED_CHAINS.search(low): stats['excluded worldwide mega chain'] += 1; continue
        if EXCLUDE.search(low): stats['not public'] += 1; continue
        if str(e['FHRSID']) in known: stats['already listed'] += 1; continue
        key = (norm(name), norm(e['PostCode']))
        if key in seen: stats['duplicate'] += 1; continue
        seen.add(key)
        # A hand-curated listing of the same place keeps its own entry.
        if re.search(re.escape(name) + r"[\"'][^\n]*" + re.escape(e['PostCode']), curated, re.I): stats['curated'] += 1; continue
        profile = next((k for k, rx in RULES if rx.search(low)), None)
        if profile: stats['named cuisine'] += 1
        else: profile = FALLBACK[e['BusinessTypeID']]; stats['type fallback'] += 1
        area = AREA.get(e['LocalAuthorityName'], e['LocalAuthorityName'])
        if area not in areas: areas.append(area)
        rows.append([e['FHRSID'], name, areas.index(area), ', '.join(lines), profile, g, 1 if profile in CAFE_KIND else 0])
    rows.sort(key=lambda r: r[0])
    today = datetime.date.today().isoformat()
    ts = f"""// Generated by scripts/import-london-fsa.py from the FSA open ratings API (api.ratings.food.gov.uk).
// Every restaurant, café, pub and takeaway in the 33 London authorities with hygiene rating 4–5, or rating 3
// where food handling or cleanliness is Good. Names/addresses/ratings are real; cuisine is inferred from the
// business name (else the FSA business type) and the single menu is a cuisine-level editorial estimate.
// Rows are a JSON string so this large list stays cheap to type-check and parse.
import type {{ Venue }} from './venues';
import {{ profiles }} from './importedVenues';

const areas: string[] = {json.dumps(areas)};
const cuisines: Record<string, string> = {json.dumps(CUISINE)};
const designations: Record<string, string> = {{ '5': 'FSA hygiene 5', '4': 'FSA hygiene 4', h: 'FSA hygiene 3 · good hygienic food handling', c: 'FSA hygiene 3 · good cleanliness' }};
type Row = [id: number, name: string, area: number, address: string, profile: string, grade: string, cafe: 0 | 1];
const rows: Row[] = JSON.parse({json.dumps(json.dumps(rows, ensure_ascii=False, separators=(',', ':')), ensure_ascii=False)});

const menus = Object.fromEntries(Object.entries(profiles).map(([key, {{ label, ...p }}]) => [key, [{{ ...p, name: `Typical ${{label}} dishes`, estimated: true }}]]));
export const londonFsaVenues: Venue[] = rows.map(([id, name, area, address, profile, grade, cafe]) => ({{
  id: `fsa-${{id}}`, name, city: 'London', area: areas[area], kind: cafe ? 'Café' : 'Restaurant', address,
  cuisine: cuisines[profile] ?? profiles[profile].label, designation: designations[grade],
  source: `https://ratings.food.gov.uk/business/${{id}}`, checkedAt: '{today}', estimated: true, menus: menus[profile],
}}));
"""
    open(f'{ROOT}/src/data/londonFsaVenues.ts', 'w').write(ts)
    print(len(rows), 'venues,', len(areas), 'areas', dict(stats))
    print(collections.Counter(r[4] for r in rows).most_common())

main()
