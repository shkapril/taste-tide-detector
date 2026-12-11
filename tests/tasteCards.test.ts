import { describe, test, expect } from 'bun:test';
import { tasteKeys } from '../src/data/venues';
import { cardFromParam, cardMood, cardSlug, myTasteCard, tasteCards } from '../src/lib/tasteCards';

describe('taste cards', () => {
  test('there are 16 taste cards, each reachable by its own link name', () => {
    expect(tasteCards.length).toBe(16);
    expect(new Set(tasteCards.map(cardSlug)).size).toBe(16);
    for (const card of tasteCards) expect(cardFromParam(cardSlug(card))).toBe(card);
    expect(cardFromParam('united-states')?.name).toBe('United States');
    expect(cardFromParam('atlantis')).toBeNull();
    expect(cardFromParam(null)).toBeNull();
  });
  test('a card ranks places with its own palate on the 0-10 scale', () => {
    const mood = cardMood(cardFromParam('mexico')!);
    expect(mood).toEqual({ sweet: 3, sour: 4, rich: 6, bitter: 1, salty: 5, spicy: 7, umami: 8 });
  });
  test('a person gets a card only after finishing all seven tastes', () => {
    const scores = { sweet: 9, sour: 1, rich: 6, bitter: 1, salty: 3, spicy: 1, umami: 4 };
    expect(myTasteCard(scores, tasteKeys.slice(0, 6))).toBeNull();
    expect(myTasteCard(scores, [...tasteKeys])?.name).toBe('Belgium');
  });
});

describe('likes shared per taste card', () => {
  test('only people who have a taste card share their likes', async () => {
    const { likesToShare } = await import('../src/lib/cardLikes');
    expect(likesToShare(['a', 'b'], null, false)).toBeNull();
    expect(likesToShare(['a', 'b', 'a'], 'korea', false)).toEqual({ card: 'korea', venues: ['a', 'b'] });
  });
  test('losing the card withdraws likes shared earlier', async () => {
    const { likesToShare } = await import('../src/lib/cardLikes');
    expect(likesToShare(['a'], null, true)).toEqual({ card: null, venues: [] });
  });
});
