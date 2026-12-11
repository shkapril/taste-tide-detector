import { getCharacter, tasteCharacters, type TasteCharacter } from '@/data/tasteCharacters';
import { tasteKeys, type TasteKey } from '@/data/venues';

/** The 16 taste cards people can receive; Explore's `card` URL param names one by slug. */
export const tasteCards = tasteCharacters;

export const cardSlug = (card: TasteCharacter) => card.name.toLowerCase().replace(/\s+/g, '-');

export const cardFromParam = (value: string | null): TasteCharacter | null =>
  tasteCards.find(card => cardSlug(card) === value?.toLowerCase()) ?? null;

/** A card's ideal palate on the 0-10 scale the mood sliders and matching use. */
export const cardMood = (card: TasteCharacter) =>
  Object.fromEntries(tasteKeys.map(k => [k, Math.round(card.idealScores[k] / 10)])) as Record<TasteKey, number>;

/** The card a person received; it exists only once all seven tastes are finished. */
export function myTasteCard(scores: Partial<Record<TasteKey, number>>, completed: string[]): TasteCharacter | null {
  if (!tasteKeys.every(k => completed.includes(k))) return null;
  return getCharacter(Object.fromEntries(tasteKeys.map(k => [k, (scores[k] ?? 5) * 10])) as Record<TasteKey, number>);
}

/** The three strongest tastes of a card, used to highlight taste bars. */
export const cardTopTastes = (card: TasteCharacter) =>
  [...tasteKeys].sort((a, b) => card.idealScores[b] - card.idealScores[a]).slice(0, 3);
