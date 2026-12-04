import { translate } from '@/lib/i18n';
import { tasteKeys, type TasteKey } from '@/data/venues';
import { readStored, type RecommendationPreferences } from '@/lib/recommendations';

export const tasteLabel = (key: string) => translate(key === 'rich' ? 'Rich & buttery' : key.charAt(0).toUpperCase() + key.slice(1));

/** Reads the on-device quiz result: scores, completed tastes and dietary preferences. */
export function readTasteProfile() {
  const scores = readStored<Partial<Record<TasteKey, number>>>('quizScores', {});
  const completedValue = readStored<unknown>('completedQuizzes', []);
  const completed = Array.isArray(completedValue)
    ? tasteKeys.filter(k => completedValue.includes(k) && typeof scores[k] === 'number' && Number.isFinite(scores[k]))
    : [];
  const prefs = readStored<RecommendationPreferences>('tastePreferences', {});
  return { scores, completed: completed as TasteKey[], prefs };
}

export function readSaved(): string[] {
  const value = readStored<unknown>('savedTasteVenues', []);
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}
