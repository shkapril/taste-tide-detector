# Project Rules

- Quiz question selection stays Bayesian/adaptive by default; a comparison may only be force-served when it carries the `guaranteed` flag on its `quizData.ts` entry, so which questions a user sees is controlled by the dataset rather than by hard-coded question order.

- Keep real venue/menu source links separate from editorial taste and ingredient estimates; estimates must never be presented as certified allergen data.
- Restaurant recommendations compare only completed quiz dimensions, exclude avoided ingredients without quiz vegan overrides, and persist venue likes on-device until account support is explicitly requested.
- Venue detail lives at /explore/:venueId; Explore filters (city, type, q, saved) live in URL search params so links and back navigation keep them.
- Profile image export uses a fixed, offscreen character-and-radar canvas with static chart rendering and decoded images; this keeps private details out and capture independent of viewport and animation timing.
- Imported venues (src/data/importedVenues.ts, generated from the cultural-cravings project) carry real names/addresses/sources but only one cuisine-level estimated menu flagged `estimated`; keep them out of "dishes matched to you" and omit their repeated matching-menu line on Explore cards. Preserve estimate disclosures in the footer and detail screen so typical-cuisine guesses are never shown as a venue's real menu.
- UI language (EN/KO) uses src/lib/i18n.tsx: wrap English UI text in t()/translate() and add Korean in src/lib/i18nKo.ts keyed by the English text; missing keys fall back to English so new copy never breaks. Country names go through countryName() because some collide with ingredient names.

- Available cities and URL helpers live in src/data/venues.ts; only data-backed cities need a city module and loader. Keep upcoming Explore tabs separate and disable venue queries for them, so Coming soon never downloads venue data.
- Keep package tabs and bilingual included-city descriptions in src/data/venues.ts alongside upcoming selections; packages stay non-data-backed so opening them never loads venue rows.
- Keep primary and additional Explore selections in src/data/venues.ts; render additional selections in one dropdown and reuse the URL city handler so pagination and venue-type resets stay consistent.
- Singapore venues (src/data/singaporeVenues.ts) come from SFA SAFE grade A/B records and NEA hawker centres (data.gov.sg); like other imports they carry cuisine-level estimated menus only.
- Chef loading screens use a mobile dynamic-viewport frame and cover-fit portrait with a small image overscan to prevent floating animation exposing edges; desktop sizing remains independent.
- Optional Google accounts use AccountProvider without route guards; ProfileAccount saves/loads a whitelisted profile snapshot, confirming overwrites to protect existing device/account results. Never transfer auth tokens or anonymous stats session IDs.
- Venue-name lookup uses searchPlaces to bypass browsing filters across cities; excluded menus retain null match and dietary warnings, so search never makes them recommendations.
- London-wide FSA listings live in src/data/londonFsaVenues.ts, regenerated only by scripts/import-london-fsa.py (rows stored as a JSON string, ids fsa-<FHRSID>); hand edits are lost on re-import and stable ids keep saved places and links working.
- Exclude delivery-only kitchens in the London city module via deliveryKitchens.ts (name labels plus `deliveryOnlySites` address rules) so browsing, search, saved results and detail lookup agree after reimports; add a site only with an operator or planning source, since long multi-brand names or industrial addresses alone are not evidence.
- Venue rows load per city through src/data/cityVenues.ts (loadCityVenues, loadAllVenues, loadVenueById) with TanStack Query; never import src/data/cities/* or the generated venue files statically, so visitors download only the cities they open. All cities load only for a typed search. Explore and VenueDetail stay lazy routes.
- The places list renders one page from paginate() (PLACES_PER_PAGE) with the page in the `page` URL param, reset by any filter or mood change; rendering every match froze the screen.
- App photos are stored as WebP no larger than 800px (chef loading art 1400px); multi-megabyte originals made quiz cards stall on mobile.

- Korean text for venue data (city, area, cuisine line, menu names, badges, ingredients) comes from src/lib/placeText.ts helpers, not i18nKo.ts, so it loads only with the restaurant screens; tests/placeText.test.ts fails when a dataset value has no Korean.
- Store Revised Romanization of Hangul-only venue names in name and original Hangul in localName; venueDisplayName selects the UI language, while search indexes both and maps retain the source name for accurate lookup. Preserve existing Latin brand names and venue IDs.
- Chain brands come only from the curated directory in src/lib/brands.ts (name pattern + one home country + iconic flag); a brand is iconic/local in its home country and global elsewhere, so a new city needs only its country and brands there. Never cluster on repeated names alone: unrelated owners share names like "The Crown". Explore folds a chain into one card per city via clusterBrands; saved-only lists stay per branch. The default (All) list hides global chains; they show only under the Global chains filter, in name search and in Saved.

- Iconic labels are country-free in list, detail and filters; curated boutique cafe/bakery signatures use the iconic flag without a branch-count threshold, so expanding cities does not lengthen badges. Match Arome Bakery specifically, never unrelated Arome Cafe.

- Explore's food-type and price filters live in src/lib/foodFilters.ts (URL params `food`, `price`): food types group the existing cuisine line, and price levels 1-4 are estimates from chain, award and cuisine because no dataset has real prices; keep them labelled as estimates. The price sign comes from `currencySymbol` by country, so a new city needs only its country; tests/foodFilters.test.ts fails when an imported cuisine has no food type.
