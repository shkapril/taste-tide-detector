import { describe, test as it, expect } from 'bun:test';
import { quizDataMap } from '../src/data/quizData';
import { shouldFilterByDiet } from '../src/data/allergens';
import { foodContainsBlockedIngredient, defaultAvoidancesForStyle, getFoodIngredients } from '../src/data/foodIngredients';

const options = Object.entries(quizDataMap).flatMap(([cat, items]) =>
  (items as any[]).flatMap(item => [item.optionA, item.optionB].map(o => ({ cat, id: item.id, name: o.name as string, image: String(o.image) }))),
);
const repeated = (values: string[]) => [...new Set(values.filter((v, i) => values.indexOf(v) !== i))];

describe('quiz dishes appear only once', () => {
  it('uses every dish name in a single comparison across all seven quizzes', () => {
    const approvedRepeat = (o: typeof options[number]) => o.id === 'bitter-17' && o.name === 'Black Coffee';
    expect(repeated(options.filter(o => !approvedRepeat(o)).map(o => o.name.toLowerCase()))).toEqual([]);
    expect(options.filter(o => o.name === 'Black Coffee').map(o => o.id).sort()).toEqual(['bitter-1', 'bitter-17']);
  });

  it('uses every photo for a single dish across all seven quizzes', () => {
    expect(repeated(options.filter(o => o.image && !(o.id === 'bitter-17' && o.name === 'Black Coffee')).map(o => o.image))).toEqual([]);
  });

  it('still has at least eight comparisons in every quiz', () => {
    for (const [cat, items] of Object.entries(quizDataMap)) {
      expect([cat, (items as any[]).filter(i => !i.onlyForStyles).length >= 8]).toEqual([cat, true]);
    }
  });

  it('keeps the plant-based top-up comparisons available to vegan eaters with the default vegan avoidances', () => {
    const blocked = defaultAvoidancesForStyle('vegan');
    const all = Object.values(quizDataMap).flat() as any[];
    for (const id of ['sweet-30', 'salty-13', 'salty-14', 'rich-22', 'rich-23', 'rich-24', 'rich-25', 'rich-26', 'sweet-31', 'bitter-16', 'salty-15', 'salty-16', 'spicy-19', 'spicy-20', 'spicy-21']) {
      const i = all.find(q => q.id === id);
      const shown = !!i && !shouldFilterByDiet(i.dietary, i.optionA.name, i.optionB.name, ['vegan']) &&
        [i.optionA, i.optionB].every((o: any) => getFoodIngredients(o.name).length > 0 && !foodContainsBlockedIngredient(o.name, blocked));
      expect([id, shown]).toEqual([id, true]);
    }
  });
});
