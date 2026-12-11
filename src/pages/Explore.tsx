import { countryName, useLang, useT } from '@/lib/i18n';
import { cardFromParam, cardMood, cardSlug, cardTopTastes, myTasteCard, tasteCards } from '@/lib/tasteCards';
import { venueDisplayName } from '@/lib/venueNames';
import { areaName, brandTierName, cityName, cuisineName, designationName, koreanSearchText, menuName } from '@/lib/placeText';
import { brandDisplayName, brandFilterFromParam, brandFilters, brandOf, clusterBrands, matchesBrandFilter } from '@/lib/brands';
import { foodGroupFromParam, foodGroupOf, foodGroupsIn, priceLabel, priceLevel, priceLevels, priceLevelsFromParam, priceRange, type PriceLevel } from '@/lib/foodFilters';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchCardLikes, shareLikes } from '@/lib/cardLikes';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, ChevronDown, Heart, MapPin, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@/components/ui/dropdown-menu';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { tasteKeys, cityPackages, primaryExploreCities, additionalExploreCities, exploreCityFromParam, isAvailableCity, cityFromParam, defaultCity, type ExploreCity, type City, type TasteKey, type Venue } from '@/data/venues';
import { loadAllVenues, loadCityVenues } from '@/data/cityVenues';
import { paginate, recommend, searchPlaces, toggleSaved } from '@/lib/recommendations';
import { readSaved, readTasteProfile, tasteLabel } from '@/lib/tasteProfile';
import TasteRadar from '@/components/explore/TasteRadar';
import TasteStrip from '@/components/explore/TasteStrip';

const NO_PLACES: Venue[] = [];

export default function Explore() {
  const t = useT();
  const lang = useLang();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const selectedCity = exploreCityFromParam(params.get('city'));
  const comingSoon = !isAvailableCity(selectedCity);
  const additionalSelected = additionalExploreCities.includes(selectedCity);
  const selectCity = (value: ExploreCity) => setParams(prev => {
    const next = new URLSearchParams(prev);
    if (value === defaultCity) next.delete('city'); else next.set('city', value);
    if (value !== 'Singapore' && next.get('type') === 'Hawker centre') next.delete('type');
    next.delete('food');
    next.delete('page');
    return next;
  }, { replace: true });
  const selectedPackage = selectedCity === 'Mega City' || selectedCity === 'Gourmet City' ? cityPackages[selectedCity] : null;
  const city: City = cityFromParam(params.get('city'));
  const kinds = city === 'Singapore' ? ['All', 'Restaurant', 'Café', 'Hawker centre'] : ['All', 'Restaurant', 'Café'];
  const kind = kinds.includes(params.get('type') ?? '') ? params.get('type')! : 'All';
  const query = params.get('q') ?? '';
  const savedOnly = params.get('saved') === '1';
  const brandFilter = brandFilterFromParam(params.get('brand'));
  const food = foodGroupFromParam(params.get('food'));
  const prices = priceLevelsFromParam(params.get('price'));
  const setParam = (key: string, value: string | null) => setParams(prev => { const next = new URLSearchParams(prev); if (value) next.set(key, value); else next.delete(key); next.delete('page'); return next; }, { replace: true });

  // Each city's places download only when that city is opened.
  const cityPlaces = useQuery({ queryKey: ['venues', city], queryFn: () => loadCityVenues(city), staleTime: Infinity, enabled: !comingSoon });
  // A name search looks across every city, so the other cities are fetched only once something is typed.
  const searching = !comingSoon && query.trim().length > 0;
  const allPlaces = useQuery({ queryKey: ['venues', 'all'], queryFn: loadAllVenues, staleTime: Infinity, enabled: searching });
  const places = comingSoon ? NO_PLACES : (searching && allPlaces.data) || cityPlaces.data || NO_PLACES;
  const loading = cityPlaces.isPending;
  const foodOptions = useMemo(() => foodGroupsIn(cityPlaces.data ?? NO_PLACES), [cityPlaces.data]);
  const togglePrice = (level: PriceLevel) => setParam('price', (prices.includes(level) ? prices.filter(p => p !== level) : [...prices, level].sort()).join(',') || null);

  const [saved, setSaved] = useState<string[]>(readSaved);
  const { scores, completed, prefs } = useMemo(readTasteProfile, []);
  const profileMood = useMemo(() => Object.fromEntries(tasteKeys.map(k => [k, Math.round(Math.min(10, Math.max(0, scores[k] ?? 5)))])) as Record<TasteKey, number>, [scores]);
  // A taste card from the URL ranks places by that card's palate instead of the user's own result.
  const card = cardFromParam(params.get('card'));
  const myCard = useMemo(() => myTasteCard(scores, completed), [scores, completed]);
  const baseMood = useMemo(() => (card ? cardMood(card) : profileMood), [card, profileMood]);
  const [moodOverride, setMoodOverride] = useState<Record<TasteKey, number> | null>(null);
  const mood = moodOverride ?? baseMood;
  const moodChanged = tasteKeys.some(k => mood[k] !== baseMood[k]);
  // Mood sliders start at the user's quiz result; untouched sliders on an incomplete profile only rank, never hide.
  const moodKeys = card || moodChanged ? [...tasteKeys] : completed;
  const cardSelect = useRef<HTMLSelectElement>(null);
  const selectCard = (value: string | null) => { setMoodOverride(null); setParam('card', value); };
  const results = useMemo(() => recommend(places, prefs, mood, moodKeys), [places, prefs, mood, moodKeys.join()]);
  const { rows: visible, nameSearch } = useMemo(() => searchPlaces(places, results, { city, kind, savedOnly, saved, query, text: koreanSearchText }), [places, results, city, kind, savedOnly, saved, query]);
  // Only one page of cards is rendered; any filter or mood change returns to page 1.
  // A chain shows as one card with branch browsing on its detail screen; saved places stay separate because each was saved on its own.
  const cards = useMemo(() => {
    // Name searches and the saved list always show global chains; otherwise they appear only under their own filter.
    // Food type and price narrow browsing and the saved list; a name search still finds a place whatever is selected.
    const rows = nameSearch ? visible : visible.filter(r => ((savedOnly && brandFilter === 'all') || matchesBrandFilter(r.venue, brandFilter))
      && (!food || foodGroupOf(r.venue) === food) && (!prices.length || prices.includes(priceLevel(r.venue))));
    return savedOnly && !nameSearch ? rows.map(r => ({ ...r, brand: brandOf(r.venue), branches: [r] })) : clusterBrands(rows);
  }, [visible, nameSearch, brandFilter, savedOnly, food, prices.join()]);
  const { rows: shown, page, pages } = paginate(cards, Number(params.get('page')));
  const listRef = useRef<HTMLElement>(null);
  const goToPage = (value: number) => {
    setParams(prev => { const next = new URLSearchParams(prev); if (value > 1) next.set('page', String(value)); else next.delete('page'); return next; });
    listRef.current?.scrollIntoView({ block: 'start' });
  };
  const changeMood = (next: Record<TasteKey, number> | null) => { setMoodOverride(next); if (params.has('page')) setParam('page', null); };
  const topTastes = card ? cardTopTastes(card) : [...completed].sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0)).slice(0, 3);
  const shownCard = card ?? myCard;
  // Likes from people holding the card in view; counts only, never who liked.
  const queryClient = useQueryClient();
  const cardLikes = useQuery({ queryKey: ['card-likes', shownCard && cardSlug(shownCard)], queryFn: () => fetchCardLikes(cardSlug(shownCard!)), staleTime: 60_000, enabled: !!shownCard });
  const likes = cardLikes.data ?? {};
  const popular = useMemo(() => results.filter(r => r.venue.city === city && likes[r.venue.id]).sort((a, b) => likes[b.venue.id] - likes[a.venue.id]).slice(0, 4), [results, city, cardLikes.data]);
  const detailPath = (id: string) => `/explore/${id}${card ? `?card=${cardSlug(card)}` : ''}`;
  const shareSaved = (list: string[]) => shareLikes(list).then(() => queryClient.invalidateQueries({ queryKey: ['card-likes'] }));
  // Likes saved before this device had a taste card are shared once it has one.
  useEffect(() => { if (myCard) shareSaved(saved); }, [myCard]);
  const topDishes = results.filter(r => r.venue.city === city && r.match !== null && !r.venue.estimated).slice(0, 4);

  function save(id: string) {
    const next = toggleSaved(saved, id);
    setSaved(next);
    localStorage.setItem('savedTasteVenues', JSON.stringify(next));
    shareSaved(next);
  }

  return (
    <main className="min-h-screen bg-secondary/40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-16 flex flex-col gap-7">
        <nav className="flex justify-between items-center">
          <Button asChild variant="ghost" size="icon" className="h-11 w-11 rounded-full text-2xl" aria-label={t("My taste profile")} title={t("My taste profile")}>
            <Link to="/results"><span aria-hidden="true">🧬</span></Link>
          </Button>
          <Button variant="ghost" aria-pressed={savedOnly} onClick={() => setParam('saved', savedOnly ? null : '1')} className={savedOnly ? 'text-primary bg-background' : ''}><Heart className={savedOnly ? 'fill-current' : ''} /> {t("Saved")} · {saved.length}</Button>
        </nav>
        <header>
          <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{t("Taste Match · Explore")}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold mt-1">{t("Places that fit your palate")}</h1>
        </header>

        <section aria-label="Your taste profile" className="flex flex-col gap-5">
          <div className="bg-card border-2 border-border rounded-xl p-5 grid md:grid-cols-[300px_1fr] gap-6 items-center">
            {card ? <TasteRadar scores={baseMood} completed={[...tasteKeys]} compare={myCard ? profileMood : undefined} /> : <TasteRadar scores={scores} completed={completed} />}
            <div className="flex flex-col gap-3 min-w-0">
              <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{card ? t(card === myCard ? 'Your taste card' : 'Browsing with another taste card') : t('Your taste profile · {n}/7 tastes', { n: completed.length })}</p>
              {shownCard && <>
                <h2 className="font-display text-2xl sm:text-3xl font-bold"><span aria-hidden="true">{shownCard.emoji}</span> {countryName(shownCard.name, lang)}</h2>
                <p className="text-sm text-muted-foreground">{t(shownCard.description)}</p>
              </>}
              {card ? (
                <p className="text-sm">{t('Places below are ranked for the {card} taste card.', { card: countryName(card.name, lang) })}{myCard && card !== myCard ? ` ${t('The dashed outline is your own taste.')}` : ''}</p>
              ) : topTastes.length ? (
                <p className={shownCard ? 'text-sm' : 'text-lg'}>{t("You lean")} <strong className="text-primary">{topTastes.map(k => tasteLabel(k).toLowerCase()).join(', ')}</strong>.</p>
              ) : <p className="text-muted-foreground">{t("No taste results yet — take a quiz to rank places by your palate.")}</p>}
              {!card && !myCard && completed.length > 0 && <p className="text-sm text-muted-foreground">{t('Finish all 7 tastes to get your own taste card.')}</p>}
              {prefs.eatingStyle && <p className="text-sm text-muted-foreground capitalize">{t('Eating style')}: {t(prefs.eatingStyle === 'all-good' ? 'All Good' : prefs.eatingStyle.charAt(0).toUpperCase() + prefs.eatingStyle.slice(1))}{prefs.blockedIngredients?.length ? t(' · avoiding {n} ingredients', { n: prefs.blockedIngredients.length }) : ''}</p>}
              <div className="flex flex-wrap gap-x-5 gap-y-1">
                {card ? <Button variant="link" className="px-0" onClick={() => selectCard(null)}>{t('Back to my taste')}</Button>
                  : <Button variant="link" className="px-0" onClick={() => navigate('/', { state: { editProfile: true } })}>{t(completed.length === 7 ? 'Edit profile' : 'Complete my taste profile')}<ArrowUpRight /></Button>}
                {!comingSoon && <Button variant="link" className="px-0" onClick={() => { cardSelect.current?.scrollIntoView({ block: 'center' }); cardSelect.current?.focus(); }}>{t('Find places for another taste card')}</Button>}
              </div>
            </div>
          </div>
          {topDishes.length > 0 && (
            <div>
              <h2 className="font-display text-xl font-bold mb-3">{card ? t('Dishes matched to the {card} taste card in {city}', { card: countryName(card.name, lang), city: cityName(city, lang) }) : t('Dishes matched to you in {city}', { city: cityName(city, lang) })}</h2>
              <div className="grid grid-flow-col auto-cols-[minmax(200px,1fr)] gap-3 overflow-x-auto pb-1 snap-x">
                {topDishes.map(({ venue, menu, match }) => (
                  <Link key={venue.id} to={detailPath(venue.id)} className="snap-start bg-card border border-border rounded-lg p-3 flex flex-col gap-1 hover:border-primary transition-colors">
                    <div className="flex justify-between items-baseline gap-2"><b className="font-display font-medium">{menuName(menu.name, lang)}</b><span className="text-sm font-bold text-primary tabular-nums">{match}%</span></div>
                    <span className="text-xs text-muted-foreground">{venueDisplayName(venue, lang)} · {areaName(venue.area, lang)}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
          {shownCard && popular.length > 0 && (
            <div>
              <h2 className="font-display text-xl font-bold mb-3">{t('Loved by {card} taste cards in {city}', { card: countryName(shownCard.name, lang), city: cityName(city, lang) })}</h2>
              <div className="grid grid-flow-col auto-cols-[minmax(200px,1fr)] gap-3 overflow-x-auto pb-1 snap-x">
                {popular.map(({ venue }) => (
                  <Link key={venue.id} to={detailPath(venue.id)} className="snap-start bg-card border border-border rounded-lg p-3 flex flex-col gap-1 hover:border-primary transition-colors">
                    <div className="flex justify-between items-baseline gap-2"><b className="font-display font-medium">{venueDisplayName(venue, lang)}</b><span className="flex items-center gap-1 text-sm font-bold text-primary tabular-nums"><Heart className="w-3.5 h-3.5 fill-current" aria-hidden="true" />{likes[venue.id]}</span></div>
                    <span className="text-xs text-muted-foreground">{cuisineName(venue.cuisine ?? venue.kind, lang)} · {areaName(venue.area, lang)}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-end gap-x-2 border-b border-border">
          <div role="tablist" aria-label="City" className="flex flex-wrap gap-0.5">
          {primaryExploreCities.map(value => (
            <button key={value} role="tab" aria-selected={selectedCity === value} onClick={() => selectCity(value)} className={`px-2.5 sm:px-4 py-2.5 font-display text-base sm:text-lg border-b-[3px] -mb-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selectedCity === value ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
              {cityName(value, lang)}
              {!isAvailableCity(value) && <span className="block font-sans text-[10px] leading-tight text-muted-foreground">{t('Coming soon')}</span>}
            </button>
          ))}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button aria-label={t('More cities')} className={`flex items-center gap-1.5 px-2.5 py-3 text-sm border-b-[3px] -mb-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${additionalSelected ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
                {additionalSelected ? cityName(selectedCity, lang) : t('More cities')}<ChevronDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="w-56 max-h-[min(360px,var(--radix-dropdown-menu-content-available-height))] overflow-y-auto rounded-xl p-1.5">
              <DropdownMenuRadioGroup value={selectedCity} onValueChange={value => selectCity(value as ExploreCity)}>
                {additionalExploreCities.map(value => (
                  <DropdownMenuRadioItem key={value} value={value} className="py-3 cursor-pointer">
                    <span className="flex w-full items-center justify-between gap-3"><span>{cityName(value, lang)}</span><span className="text-[10px] text-muted-foreground">{t('Coming soon')}</span></span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {comingSoon ? (
          <section role="status" className="bg-card border-2 border-border rounded-xl px-6 py-14 text-center">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">{cityName(selectedCity, lang)}</p>
            <h2 className="font-display text-3xl font-bold mt-2">{t('Coming soon')}</h2>
            <p className="text-sm text-muted-foreground mt-3 max-w-2xl mx-auto leading-relaxed">{selectedPackage ? t('This package includes {cities}', { cities: selectedPackage[lang] }) : t('Restaurant recommendations for {city} are coming soon.', { city: cityName(selectedCity, lang) })}</p>
          </section>
        ) : <div className="grid md:grid-cols-[240px_1fr] gap-6 items-start">
          <aside aria-label="Filters" className="bg-card border-2 border-border rounded-xl p-4 flex flex-col gap-5 md:sticky md:top-3">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold">{t("Taste card")}</span>
              <select ref={cardSelect} aria-label={t("Taste card")} value={card ? cardSlug(card) : ''} onChange={e => selectCard(e.target.value || null)} className={`w-full bg-transparent border rounded-md px-2 py-2 text-sm ${card ? 'border-primary text-primary font-medium' : 'border-border'}`}>
                <option value="">{myCard ? `${myCard.emoji} ${t('My taste')} · ${countryName(myCard.name, lang)}` : t('My taste')}</option>
                {tasteCards.map(c => <option key={c.name} value={cardSlug(c)}>{c.emoji} {countryName(c.name, lang)}{c === myCard ? ` · ${t('my card')}` : ''}</option>)}
              </select>
              <span className="text-xs text-muted-foreground">{t("See places that fit a friend's taste card.")}</span>
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold">{t("Search")}</span>
              <span className="flex items-center gap-2 border border-border rounded-md px-2">
                <Search className="w-4 h-4 text-muted-foreground" />
                <input aria-label="Search places or menus" placeholder={t("Place, area or menu…")} value={query} onChange={e => setParam('q', e.target.value || null)} className="w-full bg-transparent text-sm outline-none py-2" />
              </span>
            </label>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">{t("Type")}</span>
              <div role="group" aria-label="Venue type" className="flex flex-wrap gap-1.5">
                {kinds.map(value => <button key={value} aria-pressed={kind === value} onClick={() => setParam('type', value === 'All' ? null : value)} className={`text-xs font-medium px-3 py-1.5 rounded-full ${kind === value ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>{t(value === 'Restaurant' ? 'Restaurants' : value === 'Café' ? 'Cafés' : value === 'Hawker centre' ? 'Hawker centres' : 'All')}</button>)}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">{t("Brand")}</span>
              <div role="group" aria-label="Brand type" className="flex flex-wrap gap-1.5">
                {brandFilters.map(value => <button key={value} aria-pressed={brandFilter === value} onClick={() => setParam('brand', value === 'all' ? null : value)} className={`text-xs font-medium px-3 py-1.5 rounded-full ${brandFilter === value ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>{t(value === 'all' ? 'All' : value === 'independent' ? 'Independent' : value === 'iconic' ? 'Iconic' : value === 'local' ? 'Local chains' : 'Global chains')}</button>)}
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <span className="text-sm font-bold">{t("I'm in the mood for ...")}</span>
              {tasteKeys.map(k => (
                <label key={k} className="flex flex-col gap-1">
                  <span className="flex justify-between text-xs"><span>{tasteLabel(k)}</span><span className="tabular-nums text-muted-foreground">{mood[k]}</span></span>
                  <input type="range" min={0} max={10} step={1} value={mood[k]} aria-label={tasteLabel(k)} onChange={e => changeMood({ ...mood, [k]: Number(e.target.value) })} className="accent-primary w-full" />
                </label>
              ))}
              {moodChanged && <button onClick={() => changeMood(null)} className="self-start text-xs font-medium text-primary underline">{t(card ? 'Reset to this taste card' : 'Reset to my taste profile')}</button>}
            </div>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold">{t("Food type")}</span>
              <select aria-label={t("Food type")} value={food ?? ''} onChange={e => setParam('food', e.target.value || null)} className="w-full bg-transparent border border-border rounded-md px-2 py-2 text-sm">
                <option value="">{t("All food types")}</option>
                {foodOptions.map(group => <option key={group.id} value={group.id}>{group[lang]}</option>)}
              </select>
            </label>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-semibold">{t("Price")}</span>
              <div role="group" aria-label={t("Price")} className="flex flex-wrap gap-1.5">
                {priceLevels.map(level => <button key={level} aria-pressed={prices.includes(level)} title={priceRange(level, city)} onClick={() => togglePrice(level)} className={`text-xs font-medium px-3 py-1.5 rounded-full tracking-wider ${prices.includes(level) ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>{priceLabel(level, city)}</button>)}
              </div>
              <span className="text-xs text-muted-foreground">{t("Estimated per person, based on food type.")}</span>
            </div>
            <p className="text-xs text-muted-foreground">{t("Dishes with ingredients you avoid are already hidden.")}</p>
          </aside>

          <section ref={listRef} aria-label="Places" className="flex flex-col gap-3 scroll-mt-3">
            {nameSearch && <p className="text-sm text-muted-foreground">{t('Name search shows places across cities, types and saved filters. Dietary restrictions still apply to menu matches.')}</p>}
            {loading ? <p role="status" className="text-sm text-muted-foreground">{t('Loading places…')}</p>
              : cityPlaces.isError ? (
                <div role="alert" className="p-8 text-center border-2 border-dashed border-border rounded-xl bg-card">
                  <p className="text-sm">{t("Couldn't load places. Check your connection and try again.")}</p>
                  <Button variant="link" onClick={() => cityPlaces.refetch()}>{t('Try again')}</Button>
                </div>
              ) : <p className="text-sm text-muted-foreground">{t(moodKeys.length ? '{n} places · sorted by taste match' : '{n} places · curated selection', { n: cards.length })}</p>}
            {shown.map(({ venue, menu, match, menus, brand, branches }) => {
              const isSaved = saved.includes(venue.id);
              const chain = brand && branches.length > 1 ? `${venue.city}|${brand.name}` : null;
              const detailState = { exploreSearch: `?${params.toString()}` };
              const liked = branches.reduce((n, b) => n + (likes[b.venue.id] ?? 0), 0);
              return (
                <article key={venue.id} className="relative bg-card border-2 border-border rounded-xl p-4 hover:border-primary transition-colors grid grid-cols-[56px_1fr] sm:grid-cols-[64px_1fr_auto] gap-4 items-center">
                  <Link to={detailPath(venue.id)} state={detailState} aria-label={t("Details for {place}", { place: chain ? brandDisplayName(brand!, lang) : venueDisplayName(venue, lang) })} className="absolute inset-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                  <div className="flex flex-col items-center">
                    <span className={`font-display text-2xl font-bold tabular-nums ${match !== null && match >= 80 ? 'text-primary' : ''}`}>{match ?? '–'}</span>
                    <span className="text-[10px] tracking-widest text-muted-foreground">{t("MATCH")}</span>
                  </div>
                  <div className="min-w-0 flex flex-col gap-1">
                    <h3 className="text-lg font-medium">{chain ? brandDisplayName(brand!, lang) : venueDisplayName(venue, lang)}</h3>
                    <p className="text-sm text-muted-foreground flex flex-wrap gap-x-3"><span>{cuisineName(venue.cuisine ?? venue.kind, lang)}</span><span title={t("Estimated price range")} className="tracking-wider">{priceLabel(priceLevel(venue), venue.city)}</span>{chain ? <span>{t('{n} branches in {city}', { n: branches.length, city: cityName(venue.city, lang) })}</span> : <><span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{areaName(venue.area, lang)}</span>{venue.designation && <span className="text-xs font-medium px-2 rounded-full bg-accent/40 text-foreground">{designationName(venue.designation, lang)}</span>}</>}{brand && <span className={`text-xs font-medium px-2 rounded-full ${brand.tier === 'iconic' ? 'bg-primary/10 text-primary' : 'bg-secondary text-foreground'}`}>{brandTierName(brand.tier, brand.country, lang)}</span>}{menus.length > 1 && <span>{t("{n} menus fit you", { n: menus.length })}</span>}{shownCard && liked > 0 && <span className="flex items-center gap-1 text-primary font-medium" title={t('Likes from people with the {card} taste card', { card: countryName(shownCard.name, lang) })}><Heart className="w-3 h-3 fill-current" aria-hidden="true" />{t('{n} with this taste card', { n: liked })}</span>}</p>
                    {nameSearch && !chain && <p className="text-xs text-muted-foreground">{cityName(venue.city, lang)}</p>}
                    {menu ? <>
                      {!venue.estimated && <p className="text-xs font-semibold text-primary">{t('Best pick: {menu}', { menu: menuName(menu.name, lang) })}</p>}
                      <TasteStrip taste={menu.taste} highlight={topTastes} />
                    </> : <p className="text-xs font-medium text-destructive">{t('No menus fit your dietary preferences. Check ingredients with the venue.')}</p>}
                  </div>
                  <div className="relative z-10 col-span-2 sm:col-span-1 flex gap-2 sm:justify-end">
                    <Button size="icon" variant="ghost" aria-label={`${isSaved ? 'Unsave' : 'Save'} ${venueDisplayName(venue, lang)}`} title={chain ? t('Save selected branch: {place}', { place: venueDisplayName(venue, lang) }) : undefined} aria-pressed={isSaved} onClick={() => save(venue.id)} className="text-primary"><Heart className={isSaved ? 'fill-current' : ''} /></Button>
                    <Button asChild variant="outline"><Link to={detailPath(venue.id)} state={detailState}>{t("Details")}</Link></Button>
                  </div>
                </article>
              );
            })}
            {pages > 1 && (
              <nav aria-label={t('Pages')} className="flex items-center justify-between gap-3 pt-2">
                <Button variant="outline" disabled={page <= 1} onClick={() => goToPage(page - 1)}>{t('Previous')}</Button>
                <span className="text-sm text-muted-foreground tabular-nums" aria-live="polite">{t('Page {page} of {pages}', { page, pages })}</span>
                <Button variant="outline" disabled={page >= pages} onClick={() => goToPage(page + 1)}>{t('Next')}</Button>
              </nav>
            )}
            {!cards.length && !loading && !cityPlaces.isError && (
              <div className="p-8 text-center border-2 border-dashed border-border rounded-xl bg-card">
                <h3 className="font-display text-xl">{t("No matching places here yet")}</h3>
                <p className="text-muted-foreground text-sm mt-2">{t(savedOnly ? 'No saved places match these filters.' : 'Try another city or fewer filters.')}</p>
                <Button variant="link" onClick={() => setParams(city === defaultCity ? {} : { city }, { replace: true })}>{t("Clear filters")}</Button>
              </div>
            )}
          </section>
        </div>

        }
        <footer className="text-xs text-muted-foreground space-y-1.5 max-w-[70ch]">
          <p>{t("Matches compare your completed tastes with estimated menu taste profiles, not customer ratings. Places marked “cuisine estimate” have no digitised menu yet, so they are matched on dishes typical of their cuisine.")}</p>
          <p>{t("Ingredient lists are estimates, not certified allergen information. Confirm ingredients and cross-contact with the venue before ordering.")}</p>
          <p>{t("Price ranges are estimates based on food type, not a venue's actual prices.")}</p>
          <p>{t("Likes are saved on this device. Once you have a taste card, an anonymous count of your likes is added to that card's totals.")}</p>
        </footer>
      </div>
    </main>
  );
}
