import type { QuizItem, QuizType } from '@/data/quizData';

export const QUIZ_DATASET_VERSION = '2026-12-15-v1';
export type QuizEventType = 'started' | 'answer' | 'undo' | 'restarted' | 'completed' | 'left';

// Each category visit/restart is a separate attempt; undo is an explicit event.
export function buildQuizEvent(input: {
  sessionId: string; attemptId: string; sequence: number; category: QuizType;
  type: QuizEventType; questionIndex: number; language: 'en' | 'ko';
  question?: QuizItem; selected?: 'A' | 'B'; elapsedMs?: number; score?: number;
}) {
  return {
    id: crypto.randomUUID(), session_id: input.sessionId, attempt_id: input.attemptId,
    sequence: input.sequence, category: input.category, event_type: input.type,
    question_index: input.questionIndex, language: input.language,
    dataset_version: QUIZ_DATASET_VERSION,
    comparison_id: input.question?.id ?? null,
    option_a: input.question?.optionA.name ?? null,
    option_b: input.question?.optionB.name ?? null,
    selected_option: input.selected ?? null,
    response_time_ms: input.elapsedMs === undefined ? null : Math.min(86400000, Math.max(0, Math.round(input.elapsedMs))),
    score: input.score ?? null,
  };
}

// Synchronous gate prevents double clicks during the existing transition delay.
export function createChoiceGate() {
  let locked = false;
  return {
    take: () => { if (locked) return false; locked = true; return true; },
    release: () => { locked = false; },
    isLocked: () => locked,
  };
}