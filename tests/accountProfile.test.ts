import { describe, test, expect } from 'bun:test';
import { captureProfile, restoreProfile } from '../src/lib/accountProfile';

const storage = (values: Record<string, string>) => ({ getItem: (k: string) => values[k] ?? null, setItem: (k: string, v: string) => { values[k] = v; }, removeItem: (k: string) => { delete values[k]; } });
describe('optional account profile transfer', () => {
  test('includes quiz results, preferences and liked venues without tokens or stats IDs', () => {
    const values = { quizScores: '{"sweet":7}', completedQuizzes: '["sweet"]', tastePreferences: '{"blockedIngredients":["peanut"]}', savedTasteVenues: '["london-1"]', resultSessionId: 'private-session', token: 'private-token' };
    expect(captureProfile(storage(values))).toEqual({ quizScores: { sweet: 7 }, completedQuizzes: ['sweet'], tastePreferences: { blockedIngredients: ['peanut'] }, savedTasteVenues: ['london-1'] });
  });
  test('restoring replaces only profile records and clears stale DNA without changing anonymous sessions', () => {
    const values = { quizScores: '{"sweet":2}', tasteDNA: '{"old":true}', resultSessionId: 'unchanged' };
    restoreProfile({ quizScores: { sweet: 9 }, completedQuizzes: ['sweet'] }, storage(values));
    expect(values.quizScores).toBe('{"sweet":9}');
    expect(values.tasteDNA).toBeUndefined();
    expect(values.resultSessionId).toBe('unchanged');
  });
});