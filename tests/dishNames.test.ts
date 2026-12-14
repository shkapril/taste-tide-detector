import { describe, test as it, expect } from 'bun:test';
import { quizDataMap } from '../src/data/quizData';
import { dishKo, dishName } from '../src/lib/dishNamesKo';

describe('quiz dish names', () => {
  it('has a Korean name for every dish in every quiz category', () => {
    const names = new Set<string>();
    for (const items of Object.values(quizDataMap)) for (const item of items as any[]) {
      names.add(item.optionA.name);
      names.add(item.optionB.name);
    }
    expect(names.size).toBeGreaterThan(100);
    const missing = [...names].filter(n => !/[가-힣]/.test(dishKo[n] ?? ''));
    expect(missing).toEqual([]);
  });

  it('shows Korean only when the language is Korean', () => {
    expect(dishName('Caramel Popcorn', 'ko')).toBe('캐러멜 팝콘');
    expect(dishName('Baklava', 'ko')).toBe('바클라바');
    expect(dishName('French Macaron', 'ko')).toBe('마카롱');
    expect(dishName('Caramel Popcorn', 'en')).toBe('Caramel Popcorn');
  });
});
