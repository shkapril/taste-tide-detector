import { useLang, useT } from '@/lib/i18n';
import { venueDisplayName } from '@/lib/venueNames';
import { brandDisplayName, brandOf } from '@/lib/brands';
import { priceLabel, priceLevel } from '@/lib/foodFilters';
import { areaName, brandTierName, cityName, cuisineName, designationName, ingredientName, menuName } from '@/lib/placeText';
import { useMemo, useState } from 'react';
import { countryName } from '@/lib/i18n';
import { cardFromParam, cardMood, cardSlug, myTasteCard } from '@/lib/tasteCards';
import { fetchCardLikes, shareLikes } from '@/lib/cardLikes';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Heart, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { tasteKeys, cityQuery } from '@/data/venues';
import { loadCityVenues, loadVenueById } from '@/data/cityVenues';
import { matchTaste, menuAllowed, toggleSaved } from '@/lib/recommendations';
import { readSaved, readTasteProfile, tasteLabel } from '@/lib/tasteProfile';
import TasteRadar from '@/components/explore/TasteRadar';

export default function VenueDetail() {
  const t = useT();
  const lang = useLang();
  const { venueId } = useParams();
  const lookup = useQuery({ queryKey: ['venue', venueId], queryFn: () => loadVenueById(venueId!), staleTime: Infinity, enabled: !!venueId });
  const venue = lookup.data;
  const location = useLocation();
  const exploreSearch = typeof location.state?.exploreSearch === 'string' && location.state.exploreSearch.startsWith('?') ? location.state.exploreSearch : null;
  const brand = venue ? brandOf(venue) : null;
  const cityPlaces = useQuery({ queryKey: ['venues', venue?.city], queryFn: () => loadCityVenues(venue!.city), staleTime: Infinity, enabled: !!brand });
  const branches = useMemo(() => brand ? (cityPlaces.data ?? []).filter(v => brandOf(v)?.name === brand.name).sort((a, b) => a.name.localeCompare(b.name) || a.address.localeCompare(b.address)) : [], [cityPlaces.data, brand?.name]);
  const profile = useMemo(readTasteProfile, []);
  const { prefs } = profile;
  // A taste card in the link (from Explore's card filter) matches menus to that card instead of the user's own result.
  const [search] = useSearchParams();
  const card = cardFromParam(search.get('card'));
  const scores = card ? cardMood(card) : profile.scores;
  const completed = card ? [...tasteKeys] : profile.completed;
  const shownCard = card ?? myTasteCard(profile.scores, profile.completed);
  const queryClient = useQueryClient();
  const cardLikes = useQuery({ queryKey: ['card-likes', shownCard && cardSlug(shownCard)], queryFn: () => fetchCardLikes(cardSlug(shownCard!)), staleTime: 60_000, enabled: !!shownCard });
  const [saved, setSaved] = useState<string[]>(readSaved);

  if (venueId && lookup.isPending) {
    return <main className="min-h-screen flex items-center justify-center p-6"><p role="status" className="text-muted-foreground">{t('Loading place…')}</p></main>;
  }
  if (lookup.isError) {
    return (
      <main role="alert" className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
        <p>{t("Couldn't load places. Check your connection and try again.")}</p>
        <Button variant="link" onClick={() => lookup.refetch()}>{t('Try again')}</Button>
      </main>
    );
  }
  if (!venue) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="font-display text-3xl">{t("Place not found")}</h1>
        <Button asChild variant="link"><Link to="/explore">{t("Back to Taste Match")}</Link></Button>
      </main>
    );
  }
  const menus = venue.menus
    .map(menu => ({ menu, allowed: menuAllowed(menu, prefs), match: matchTaste(menu, scores, completed) }))
    .sort((a, b) => Number(b.allowed) - Number(a.allowed) || (b.match ?? 0) - (a.match ?? 0));
  const best = menus.find(m => m.allowed);
  const isSaved = saved.includes(venue.id);
  const liked = cardLikes.data?.[venue.id] ?? 0;
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venue.localName || venue.name} ${venue.address}`)}`;
  function save(id = venue!.id) {
    const next = toggleSaved(saved, id);
    setSaved(next);
    localStorage.setItem('savedTasteVenues', JSON.stringify(next));
    shareLikes(next).then(() => queryClient.invalidateQueries({ queryKey: ['card-likes'] }));
  }

  return (
    <main className="min-h-screen bg-secondary/40">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-16 flex flex-col gap-6">
        <nav className="flex justify-between items-center">
          <Button asChild variant="ghost"><Link to={`/explore${exploreSearch ?? cityQuery(venue.city)}`}><ArrowLeft /> {t("All places")}</Link></Button>
          <div className="flex items-center gap-1">
            <Button asChild variant="ghost" size="icon" className="h-11 w-11 rounded-full text-2xl" aria-label={t("My taste profile")} title={t("My taste profile")}>
              <Link to="/results"><span aria-hidden="true">🧬</span></Link>
            </Button>
            <Button variant="ghost" aria-pressed={isSaved} onClick={() => save()} className="text-primary"><Heart className={isSaved ? 'fill-current' : ''} />{t(isSaved ? 'Saved' : 'Save place')}</Button>
          </div>
        </nav>
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{cuisineName(venue.cuisine ?? venue.kind, lang)} · <span title={t("Estimated price range")}>{priceLabel(priceLevel(venue), venue.city)}</span> · {areaName(venue.area, lang)}, {cityName(venue.city, lang)}{brand ? ` · ${brandTierName(brand.tier, brand.country, lang)}` : ''}{venue.designation ? ` · ${designationName(venue.designation, lang)}` : ''}</p>
            {brand && <p className="text-sm font-semibold text-primary mt-2">{brandDisplayName(brand, lang)} · {t('Selected branch')}</p>}
            <h1 className="font-display text-4xl sm:text-5xl font-bold mt-1">{venueDisplayName(venue, lang)}</h1>
            {lang === 'ko' && venue.localName && <p className="text-muted-foreground mt-1">{venue.name}</p>}
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground mt-2"><MapPin className="w-4 h-4" />{venue.address}</p>
            {shownCard && liked > 0 && <p className="flex items-center gap-1.5 text-sm font-medium text-primary mt-2"><Heart className="w-4 h-4 fill-current" aria-hidden="true" />{t('Liked by {n} people with the {card} taste card', { n: liked, card: countryName(shownCard.name, lang) })}</p>}
          </div>
          {best?.match != null && <div className="text-right"><span className="font-display text-5xl font-bold text-primary tabular-nums">{best.match}%</span><p className="text-xs tracking-widest text-muted-foreground">{t("BEST MATCH")}</p></div>}
        </header>
        <div className="flex gap-2">
          <Button asChild><a target="_blank" rel="noopener noreferrer" href={mapUrl}>{t("Open map")}<ArrowUpRight /></a></Button>
          <Button asChild variant="outline"><a href={venue.source} target="_blank" rel="noopener noreferrer">{t(venue.estimated ? 'Listing source' : 'Official menu')}<ArrowUpRight /></a></Button>
        </div>

        <section aria-label="Menus" className="flex flex-col gap-4">
          <h2 className="font-display text-2xl font-bold">{t(venue.estimated ? 'Typical dishes, matched to you' : 'Menu, matched to you')}</h2>
          {card && <p className="text-sm font-medium text-primary">{t('Matched to the {card} taste card, not your own taste.', { card: countryName(card.name, lang) })}</p>}
          {venue.estimated && <p className="text-sm text-muted-foreground">{t("This place's menu isn't digitised yet. The match below uses dishes typical of {cuisine}, so check the real menu before you go.", { cuisine: venue.cuisine ? cuisineName(venue.cuisine, lang) : t('its cuisine') })}</p>}
          {menus.map(({ menu, allowed, match }) => (
            <article key={menu.name} className={`bg-card border-2 rounded-xl p-5 grid md:grid-cols-[260px_1fr] gap-6 items-center ${allowed ? 'border-border' : 'border-dashed border-border opacity-70'}`}>
              <div>
                <TasteRadar scores={scores} completed={completed} compare={menu.taste} />
                <p className="text-[11px] text-center text-muted-foreground">{t(card ? 'Solid: taste card · dashed: this dish (estimate)' : 'Solid: you · dashed: this dish (estimate)')}</p>
              </div>
              <div className="flex flex-col gap-3 min-w-0">
                <div className="flex justify-between items-baseline gap-3">
                  <h3 className="font-display text-2xl">{menuName(menu.name, lang)}</h3>
                  {allowed ? match !== null && <span className="text-primary font-bold tabular-nums">{t('{n}% match', { n: match })}</span> : <span className="text-xs font-semibold text-primary">{t("Not for you · contains something you avoid")}</span>}
                </div>
                <p className="text-xs text-muted-foreground capitalize">{menu.diet === 'all-good' ? t('Contains meat') : t('{x} recipe', { x: t(menu.diet.charAt(0).toUpperCase() + menu.diet.slice(1)) })}</p>
                <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-sm">
                  {tasteKeys.map(k => (
                    <div key={k} className="contents">
                      <dt className="text-muted-foreground">{tasteLabel(k)}</dt>
                      <dd className="flex items-center gap-2">
                        <span className="h-2 flex-1 bg-secondary rounded-full overflow-hidden"><span className="block h-full bg-primary" style={{ width: `${menu.taste[k] * 10}%` }} /></span>
                        <span className="w-16 text-xs tabular-nums text-muted-foreground">{menu.taste[k]}{completed.includes(k) ? t(card ? ' / card {n}' : ' / you {n}', { n: scores[k]?.toFixed(1) ?? '' }) : ''}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="text-xs text-muted-foreground">{t('Likely ingredients: {list}.', { list: menu.ingredients.map(v => ingredientName(v, lang)).join(', ') })}</p>
                {menu.allergens.length > 0 && <p className="text-xs text-primary">{t('Potential allergens: {list}.', { list: menu.allergens.map(v => ingredientName(v, lang)).join(', ') })}</p>}
              </div>
            </article>
          ))}
        </section>
        {brand && <section aria-label={t('Branches')} className="flex flex-col gap-3">
          <h2 className="font-display text-2xl font-bold">{t('Branches')} · {brandDisplayName(brand, lang)}</h2>
          <p className="text-sm text-muted-foreground">{t('Choose a branch to see its own address and menu information.')}</p>
          {cityPlaces.isPending ? <p role="status">{t('Loading places…')}</p> : cityPlaces.isError ? <div role="alert"><p>{t("Couldn't load places. Check your connection and try again.")}</p><Button variant="link" onClick={() => cityPlaces.refetch()}>{t('Try again')}</Button></div> : <>
            <p className="text-sm text-muted-foreground">{t('{n} branches in {city}', { n: branches.length, city: cityName(venue.city, lang) })}</p>
            <ul className="divide-y divide-border rounded-xl border-2 border-border bg-card px-4">
              {branches.map(branch => <li key={branch.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0 flex-1 basis-48">
                  <Link to={`/explore/${branch.id}${card ? `?card=${cardSlug(card)}` : ''}`} state={{ exploreSearch }} aria-current={branch.id === venue.id ? 'page' : undefined} className="font-medium hover:text-primary">{venueDisplayName(branch, lang)}</Link>
                  {branch.id === venue.id && <span className="ml-2 text-xs text-primary">{t('Selected branch')}</span>}
                  <p className="text-sm text-muted-foreground">{areaName(branch.area, lang)}</p>
                  <p className="text-xs text-muted-foreground break-words">{branch.address}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button asChild variant="outline" size="sm"><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${branch.localName || branch.name} ${branch.address}`)}`} target="_blank" rel="noopener noreferrer">{t('Open map')}<ArrowUpRight /></a></Button>
                  <Button size="icon" variant="ghost" aria-label={t(saved.includes(branch.id) ? 'Unsave {place}' : 'Save {place}', { place: venueDisplayName(branch, lang) })} aria-pressed={saved.includes(branch.id)} onClick={() => save(branch.id)} className="text-primary"><Heart className={saved.includes(branch.id) ? 'fill-current' : ''} /></Button>
                </div>
              </li>)}
            </ul>
          </>}
        </section>}
        <footer className="text-xs text-muted-foreground space-y-1.5 max-w-[70ch]">
          <p>{t(venue.estimated ? 'Name and address come from the' : 'Menu names come from the')} <a href={venue.source} target="_blank" rel="noopener noreferrer" className="underline">{t("venue source")}</a>{t(', checked {date}. Taste profiles and ingredients are editorial estimates, not certified allergen information — confirm with the venue before ordering.', { date: venue.checkedAt })}</p>
        </footer>
      </div>
    </main>
  );
}
