import { describe, test as it, expect } from 'bun:test';
import { quizDataMap } from '../src/data/quizData';

const options = Object.entries(quizDataMap).flatMap(([cat, items]) =>
  (items as any[]).flatMap(item => [item.optionA, item.optionB].map(o => ({ cat, name: o.name as string, image: String(o.image) }))),
);
const repeated = (values: string[]) => [...new Set(values.filter((v, i) => values.indexOf(v) !== i))];

describe('quiz dishes appear only once', () => {
  it('uses every dish name in a single comparison across all seven quizzes', () => {
    expect(repeated(options.map(o => o.name.toLowerCase()))).toEqual([]);
  });

  it('uses every photo for a single dish across all seven quizzes', () => {
    expect(repeated(options.map(o => o.image))).toEqual([]);
  });

  it('still has at least eight comparisons in every quiz', () => {
    for (const [cat, items] of Object.entries(quizDataMap)) {
      expect([cat, (items as any[]).filter(i => !i.onlyForStyles).length >= 8]).toEqual([cat, true]);
    }
  });
});
