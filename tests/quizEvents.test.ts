import { test, expect } from 'bun:test';
import { buildQuizEvent, createChoiceGate } from '../src/lib/quizEvents';

const base = { sessionId: crypto.randomUUID(), attemptId: crypto.randomUUID(), sequence: 1,
  category: 'sweet' as const, questionIndex: 1, language: 'ko' as const };
test('answers retain the comparison and choice without personal dietary information', () => {
  const event = buildQuizEvent({ ...base, type: 'answer', selected: 'B', elapsedMs: 1240.3,
    question: { id: 'sweet-test', optionA: { name: 'A dish', image: 'a' }, optionB: { name: 'B dish', image: 'b' }, intensityA: 8, intensityB: 2 } });
  expect(event.selected_option).toBe('B');
  expect(event.option_b).toBe('B dish');
  expect(event.comparison_id).toBe('sweet-test');
  expect(event.response_time_ms).toBe(1240);
  expect(event).not.toHaveProperty('allergies');
  expect(event).not.toHaveProperty('email');
});
test('undo and restart are distinguishable from answers and completion keeps its score', () => {
  expect(buildQuizEvent({ ...base, type: 'undo' }).selected_option).toBeNull();
  expect(buildQuizEvent({ ...base, type: 'restarted' }).event_type).toBe('restarted');
  expect(buildQuizEvent({ ...base, type: 'completed', questionIndex: 8, score: 6.3 }).score).toBe(6.3);
});
test('rapid repeated choices are accepted only once until the next question', () => {
  const gate = createChoiceGate();
  expect(gate.take()).toBe(true);
  expect(gate.take()).toBe(false);
  gate.release();
  expect(gate.take()).toBe(true);
});