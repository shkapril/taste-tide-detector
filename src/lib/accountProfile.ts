// Only quiz/profile data is transferable; auth tokens and anonymous stats IDs never are.
export const profileKeys = ['quizScores', 'completedQuizzes', 'tasteDNA', 'tastePreferences', 'savedTasteVenues'] as const;
export type ProfileSnapshot = Partial<Record<typeof profileKeys[number], unknown>>;
export const pendingProfileKey = 'pendingTasteProfile';

export function captureProfile(storage: Pick<Storage, 'getItem'>): ProfileSnapshot {
  const snapshot: ProfileSnapshot = {};
  for (const key of profileKeys) {
    try {
      const value = storage.getItem(key);
      if (value !== null) snapshot[key] = JSON.parse(value);
    } catch { /* Ignore damaged on-device records. */ }
  }
  return snapshot;
}

export function restoreProfile(snapshot: ProfileSnapshot, storage: Pick<Storage, 'setItem' | 'removeItem'>) {
  for (const key of profileKeys) {
    if (snapshot[key] == null) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(snapshot[key]));
  }
}