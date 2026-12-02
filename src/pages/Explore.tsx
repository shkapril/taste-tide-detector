import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Heart, MapPin, Search, UtensilsCrossed, Coffee } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { venues, tasteKeys, type City, type TasteKey } from '@/data/venues';
import { readStored, recommend, toggleSaved, type RecommendationPreferences } from '@/lib/recommendations';
import chefImage from '@/assets/chef.png';

export default function Explore() {
  const navigate = useNavigate();
  const [city, setCity] = useState<City>('Seoul');
  const [kind, setKind] = useState('All');
  const [query, setQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState<string[]>(() => {
    const value = readStored<unknown>('savedTasteVenues', []);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  });
  const scores = readStored<Partial<Record<TasteKey, number>>>('quizScores', {});
  const completedValue = readStored<unknown>('completedQuizzes', []);
  const completed = Array.isArray(completedValue) ? tasteKeys.filter(k => completedValue.includes(k) && typeof scores[k] === 'number' && Number.isFinite(scores[k])) : [];
  const prefs = readStored<RecommendationPreferences>('tastePreferences', {});
  const results = useMemo(() => recommend(venues, prefs, scores, completed), [JSON.stringify(prefs), JSON.stringify(scores), completed.join(',')]);
  const visible = results.filter(({ venue, menus }) => venue.city === city && (kind === 'All' || venue.kind === kind) && (!savedOnly || saved.includes(venue.id)) && `${venue.name} ${venue.area} ${menus.map(m => m.menu.name).join(' ')}`.toLowerCase().includes(query.toLowerCase()));
  const topTastes = [...completed].sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0)).slice(0, 3);
  function save(id: string) {
    const next = toggleSaved(saved, id);
    setSaved(next);
    localStorage.setItem('savedTasteVenues', JSON.stringify(next));
  }
  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pb-16">
        <nav className="flex justify-between items-center py-5 border-b border-border">
          <Button variant="ghost" onClick={() => navigate('/results')}><ArrowLeft /> My taste</Button>
          <Button variant="ghost" aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)} className={savedOnly ? 'text-primary bg-secondary' : ''}><Heart /> Saved · {saved.length}</Button>
        </nav>
        <header className="py-8 sm:py-12 flex items-center justify-between gap-4">
          <div>
            <p className="text-primary text-xs uppercase mb-2">Seoul & London</p>
            <h1 className="font-display text-5xl sm:text-6xl">Taste Match</h1>
            <p className="text-muted-foreground mt-3">Restaurants, cafés & a menu that feels like you.</p>
          </div>
          <img src={chefImage} alt="Taste Match chef" className="hidden sm:block w-28 h-32 object-cover object-top rounded-lg" />
        </header>
        <section aria-label="Your taste profile" className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-5 mb-8">
          <div>
            <p className="text-sm font-medium">{completed.length ? `Your palate · ${completed.length}/7 tastes` : 'Your palate'}</p>
            {topTastes.length ? <div className="flex flex-wrap gap-x-5 mt-2">{topTastes.map(key => <span key={key} className="text-sm capitalize text-primary">{key === 'rich' ? 'Rich & buttery' : key} <span className="text-foreground">{scores[key]?.toFixed(1)}/10</span></span>)}</div> : <p className="text-sm text-muted-foreground mt-1">No taste results yet</p>}
          </div>
          <Button variant="link" onClick={() => navigate('/categories')}>{completed.length === 7 ? 'Update my taste' : 'Complete my taste profile'}<ArrowUpRight /></Button>
        </section>
        <div className="flex flex-wrap justify-between items-center gap-4 mb-5">
          <div role="group" aria-label="City" className="flex border border-border rounded-md p-1">
            {(['Seoul', 'London'] as City[]).map(value => <Button key={value} variant={city === value ? 'default' : 'ghost'} aria-pressed={city === value} onClick={() => setCity(value)}>{value === 'Seoul' ? '서울 · Seoul' : '런던 · London'}</Button>)}
          </div>
          <div role="group" aria-label="Venue type" className="flex gap-1">
            {['All', 'Restaurant', 'Café'].map(value => <Button key={value} variant={kind === value ? 'secondary' : 'ghost'} aria-pressed={kind === value} onClick={() => setKind(value)}>{value === 'Restaurant' ? <UtensilsCrossed /> : value === 'Café' ? <Coffee /> : null}{value === 'Restaurant' ? 'Restaurants' : value === 'Café' ? 'Cafés' : 'All'}</Button>)}
          </div>
        </div>
        <label className="flex items-center gap-3 border-b border-border pb-3 mb-6">
          <Search className="w-4 h-4 text-muted-foreground" />
          <input aria-label="Search places or menus" placeholder="Place, neighbourhood or menu…" value={query} onChange={event => setQuery(event.target.value)} className="w-full bg-transparent text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm p-1" />
        </label>
        <div className="flex justify-between items-center gap-3 mb-5">
          <h2 className="text-2xl font-display">{savedOnly ? 'Your saved places' : `A taste of ${city}`}</h2>
          <span className="text-xs text-muted-foreground">{visible.length} places · {completed.length ? 'Taste match order' : 'Curated selection'}</span>
        </div>
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {visible.map(({ venue, menu, match, menus }) => (
            <article key={venue.id} className="border border-border bg-card rounded-lg p-5 flex flex-col">
              <div className="flex justify-between items-start gap-3 mb-4">
                <div><p className="text-xs text-muted-foreground mb-2">{venue.kind} / {venue.area}</p><h3 className="text-2xl font-display">{venue.name}</h3></div>
                <Button size="icon" variant="ghost" title={saved.includes(venue.id) ? 'Remove from saved' : 'Save place'} aria-label={`${saved.includes(venue.id) ? 'Unsave' : 'Save'} ${venue.name}`} aria-pressed={saved.includes(venue.id)} onClick={() => save(venue.id)} className="shrink-0 text-primary"><Heart className={saved.includes(venue.id) ? 'fill-current' : ''} /></Button>
              </div>
              <div className="border-l-2 border-primary pl-3 mb-5">
                {match !== null && <p className="text-primary text-sm mb-1"><strong className="text-xl">{match}%</strong> estimated taste match</p>}
                <p className="font-medium">{menu.name}</p>
                <p className="text-xs text-muted-foreground mt-1 capitalize">{menu.diet === 'all-good' ? 'Contains meat' : `${menu.diet} recipe`} · {Object.entries(menu.taste).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([key]) => key === 'rich' ? 'rich & buttery' : key).join(' / ')}</p>
              </div>
              <details className="text-sm mb-5">
                <summary className="cursor-pointer text-muted-foreground">Menu notes{menus.length > 1 ? ` · ${menus.length} options` : ''}</summary>
                <div className="mt-3 space-y-4">{menus.map(({ menu: option }) => <div key={option.name}><p className="font-medium">{option.name}</p><p className="text-xs text-muted-foreground mt-1">Likely ingredients: {option.ingredients.map(v => v.replace(/_/g, ' ')).join(', ')}.</p>{option.allergens.length > 0 && <p className="text-xs text-primary mt-1">Potential allergens: {option.allergens.map(v => v.replace(/_/g, ' ')).join(', ')}.</p>}</div>)}<a href={venue.source} target="_blank" rel="noopener noreferrer" className="text-primary underline block text-xs">Menu source · checked {venue.checkedAt}</a></div>
              </details>
              <div className="mt-auto border-t border-border pt-4">
                <p className="flex gap-2 text-xs text-muted-foreground mb-3"><MapPin className="w-3 h-3 shrink-0 mt-0.5" />{venue.address}</p>
                <div className="flex gap-2"><Button asChild variant="outline" className="flex-1"><a target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venue.name} ${venue.address}`)}`}>Map<ArrowUpRight /></a></Button><Button asChild variant="ghost" className="flex-1"><a href={venue.source} target="_blank" rel="noopener noreferrer">Menu<ArrowUpRight /></a></Button></div>
              </div>
            </article>
          ))}
        </div>
        {!visible.length && <div className="py-16 text-center border-y border-border"><h3 className="text-2xl font-display">No matching places here yet</h3><p className="text-muted-foreground text-sm mt-2">{savedOnly ? 'No saved places match these filters.' : 'Try another city or fewer search filters.'}</p><Button variant="link" className="mt-3" onClick={() => { setQuery(''); setKind('All'); setSavedOnly(false); }}>Clear search filters</Button></div>}
        <footer className="mt-8 border-t border-border pt-5 text-xs text-muted-foreground space-y-2 leading-relaxed">
          <p>Matches use {completed.length ? `your ${completed.length} completed tastes` : 'quiz scores when available'} and estimated menu taste profiles, not customer ratings.</p>
          <p>Ingredient lists are estimates, not certified allergen information. Menus may change; confirm ingredients and cross-contact with the venue before ordering.</p>
          <p>Likes saved on this device only. Similar-taste community recommendations are not available yet.</p>
        </footer>
      </div>
    </main>
  );
}
