import { useT, useLang } from '@/lib/i18n';
import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { buildQuizEvent, createChoiceGate, QuizEventType } from '@/lib/quizEvents';
import { useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import SwipeCard from '@/components/SwipeCard';
import ActionButtons from '@/components/ActionButtons';
import ProgressBar from '@/components/ProgressBar';
import { Button } from '@/components/ui/button';
import {
  QuizItem,
  QuizType,
  quizDataMap,
  quizLabels,
} from '@/data/quizData';
import { Allergen, EatingStyle, shouldFilterItem, shouldFilterByDiet, hasVeganOverride } from '@/data/allergens';
import { foodContainsBlockedIngredient, isVeganSafeFood } from '@/data/foodIngredients';
import { submitCategoryScore, getSessionId } from '@/lib/globalStats';

const TOTAL_QUESTIONS = 8;

interface LocationState {
  quizType: QuizType;
  allergies?: Allergen[];
  eatingStyles?: EatingStyle[];
  blockedIngredients?: string[];
}

// ── 1D Bayesian State ──
interface BayesState {
  mean: number;       // current estimate (1-10 scale)
  uncertainty: number; // variance
  questionsAnswered: number;
}

function createInitialState(): BayesState {
  return { mean: 5, uncertainty: 3, questionsAnswered: 0 };
}

const NOISE = 2.5;

function updateBayes(state: BayesState, chosenIntensity: number): BayesState {
  const alpha = state.uncertainty / (state.uncertainty + NOISE);
  const newMean = state.mean + alpha * (chosenIntensity - state.mean);
  const newUnc = Math.max(0.3, state.uncertainty * (1 - alpha * 0.5));
  return { mean: newMean, uncertainty: newUnc, questionsAnswered: state.questionsAnswered + 1 };
}

// ── Adaptive Question Selection ──
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function selectNextQuestion(
  state: BayesState,
  usedIds: Set<string>,
  pool: QuizItem[]
): QuizItem | null {
  if (pool.length === 0) return null;
  const available = pool.filter(q => !usedIds.has(q.id));
  if (available.length === 0) {
    // Fallback: allow re-use
    return shuffle(pool)[0];
  }

  const q = state.questionsAnswered;

  // Guaranteed items must be asked in every run. Serve one at a random slot
  // among the first three questions, forced by the third one.
  const forced = available.filter(item => item.guaranteed);
  if (forced.length > 0 && q < 3 && (q === 2 || Math.random() < 0.5)) {
    return shuffle(forced)[0];
  }

  // Phase 1 (Q1-3): Random exploration
  if (q < 3) {
    return shuffle(available)[0];
  }

  // Phase 2 (Q4-8): Adaptive — handles the rest of the questions.
  // Picks items that bracket the current mean; as the mean stabilises,
  // this naturally selects more precise (narrower) comparisons.
  const mean = state.mean;
  const scored = available.map(item => {
    const minI = Math.min(item.intensityA, item.intensityB);
    const maxI = Math.max(item.intensityA, item.intensityB);
    // Best: brackets the mean
    const brackets = minI <= mean && maxI >= mean;
    // Score: how well it straddles the mean
    const spread = Math.abs(item.intensityA - item.intensityB);
    const centerDist = Math.abs((item.intensityA + item.intensityB) / 2 - mean);
    return {
      item,
      // A guaranteed item that somehow reached this phase is picked first.
      score: (brackets ? 10 : 0) + spread - centerDist + (item.guaranteed ? 100 : 0),
    };
  });
  scored.sort((a, b) => b.score - a.score);
  // Pick from top 3 randomly for variety
  const top = scored.slice(0, Math.min(3, scored.length));
  return top[Math.floor(Math.random() * top.length)].item;
}

// ── History for undo ──
interface HistoryEntry {
  question: QuizItem;
  state: BayesState;
  usedIds: Set<string>;
}

const Quiz = () => {
  const t = useT();
  const lang = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const locState = location.state as LocationState | null;

  const quizType = locState?.quizType || 'sweet';
  const allergies = locState?.allergies || [];
  const eatingStyles = locState?.eatingStyles || [];
  const blockedIngredients = locState?.blockedIngredients || [];
  const labels = quizLabels[quizType];

  // Filter pool based on allergies, eating styles, and specific blocked ingredients
  const pool = useMemo(() => {
    const items = quizDataMap[quizType] || [];
    return items.filter(item => {
      // onlyForStyles가 있으면 all-good 예외를 무시하고, 여기 적힌 스타일을
      // 모두 선택한 유저한테만 보여줌 (일반 dietary 필터보다 엄격)
      if (item.onlyForStyles) {
        if (eatingStyles.length === 0 || eatingStyles.includes('all-good')) return false;
        const allowed = item.onlyForStyles;
        if (!eatingStyles.every(s => (allowed as string[]).includes(s))) return false;
      }
      if (shouldFilterItem(item.optionA.name, item.optionB.name, allergies)) return false;
      // A "vegan version" option is always shown to vegan users, overriding
      // other dietary exclusions (dietary tag, blocked ingredients).
      // The override only applies when BOTH options are acceptable to a vegan:
      // either explicitly flagged vegan, or free of animal-derived ingredients.
      const optionOk = (name: string, flagged?: boolean) => flagged || isVeganSafeFood(name);
      const veganOverride =
        hasVeganOverride(item.optionA.vegan, item.optionB.vegan, eatingStyles) &&
        optionOk(item.optionA.name, item.optionA.vegan) &&
        optionOk(item.optionB.name, item.optionB.vegan);
      if (!veganOverride) {
        if (shouldFilterByDiet(item.dietary, item.optionA.name, item.optionB.name, eatingStyles)) return false;
        if (
          foodContainsBlockedIngredient(item.optionA.name, blockedIngredients) ||
          foodContainsBlockedIngredient(item.optionB.name, blockedIngredients)
        ) return false;
      }
      return true;
    });
  }, [quizType, allergies, eatingStyles, blockedIngredients]);

  const [bayesState, setBayesState] = useState<BayesState>(createInitialState);
  const [usedIds, setUsedIds] = useState<Set<string>>(new Set());
  const [currentQuestion, setCurrentQuestion] = useState<QuizItem | null>(() =>
    selectNextQuestion(createInitialState(), new Set(), pool)
  );
  const [questionNum, setQuestionNum] = useState(1);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [attemptId, setAttemptId] = useState(() => crypto.randomUUID());
  const sessionId = useRef(getSessionId());
  const sequence = useRef(0);
  const shownAt = useRef(performance.now());
  const choiceGate = useRef(createChoiceGate());
  const startedAttempt = useRef<string | null>(null);
  const { mutate: saveEvent } = useMutation({
    mutationFn: async (event: ReturnType<typeof buildQuizEvent>) => {
      const { error } = await supabase.from('quiz_events').insert(event);
      // Retrying the same event after a lost acknowledgement is idempotent.
      if (error && error.code !== '23505') throw error;
    },
    retry: 2,
  });
  const recordEvent = (type: QuizEventType, selected?: 'A' | 'B', score?: number) => {
    saveEvent(buildQuizEvent({ sessionId: sessionId.current, attemptId,
      sequence: ++sequence.current, category: quizType, type, questionIndex: questionNum,
      language: lang, question: currentQuestion ?? undefined, selected,
      elapsedMs: type === 'answer' ? performance.now() - shownAt.current : undefined, score }));
  };
  useEffect(() => {
    shownAt.current = performance.now();
    choiceGate.current.release();
  }, [currentQuestion, questionNum, attemptId]);
  useEffect(() => {
    if (startedAttempt.current === attemptId) return;
    startedAttempt.current = attemptId;
    recordEvent('started');
  }, [attemptId]);

  // Pre-compute next question for background card
  const previewQuestion = useMemo(() => {
    if (questionNum >= TOTAL_QUESTIONS || !currentQuestion) return null;
    const tempUsed = new Set(usedIds);
    tempUsed.add(currentQuestion.id);
    return selectNextQuestion(bayesState, tempUsed, pool);
  }, [bayesState, usedIds, currentQuestion, questionNum, pool]);



  const handleChoose = useCallback(
    (option: 'A' | 'B') => {
      if (!currentQuestion || !choiceGate.current.take()) return;
      recordEvent('answer', option);
      // Save history
      setHistory(prev => [...prev, { question: currentQuestion, state: bayesState, usedIds: new Set(usedIds) }]);


      const chosenIntensity = option === 'A' ? currentQuestion.intensityA : currentQuestion.intensityB;
      const newState = updateBayes(bayesState, chosenIntensity);

      const newUsed = new Set(usedIds);
      newUsed.add(currentQuestion.id);

      setBayesState(newState);
      setUsedIds(newUsed);

      setTimeout(() => {
        if (questionNum >= TOTAL_QUESTIONS) {
          // Save score for this category
          const score = newState.mean;
          const savedScores = JSON.parse(localStorage.getItem('quizScores') || '{}');
          savedScores[quizType] = score;
          localStorage.setItem('quizScores', JSON.stringify(savedScores));
          submitCategoryScore(quizType, score);
          recordEvent('completed', undefined, score);

          // Track completed quizzes
          const completed = JSON.parse(localStorage.getItem('completedQuizzes') || '[]');
          if (!completed.includes(quizType)) {
            completed.push(quizType);
            localStorage.setItem('completedQuizzes', JSON.stringify(completed));
          }

          // Navigate to category result
          navigate('/category-result', {
            state: { quizType, score, allergies, eatingStyles, blockedIngredients },
          });
        } else {
          const next = selectNextQuestion(newState, newUsed, pool);
          setCurrentQuestion(next);
          setQuestionNum(prev => prev + 1);
        }
      }, 200);
    },
    [bayesState, currentQuestion, usedIds, questionNum, navigate, pool, quizType, allergies, eatingStyles, blockedIngredients, attemptId, lang, saveEvent]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0 || choiceGate.current.isLocked()) return;
    recordEvent('undo');
    const last = history[history.length - 1];
    setBayesState(last.state);
    setUsedIds(last.usedIds);
    setCurrentQuestion(last.question);
    setQuestionNum(prev => prev - 1);
    setHistory(prev => prev.slice(0, -1));
  }, [history, attemptId, questionNum, currentQuestion, lang, saveEvent]);

  const handleRestart = useCallback(() => {
    if (choiceGate.current.isLocked()) return;
    recordEvent('restarted');
    sequence.current = 0;
    setAttemptId(crypto.randomUUID());
    const initial = createInitialState();
    setBayesState(initial);
    setUsedIds(new Set());
    setCurrentQuestion(selectNextQuestion(initial, new Set(), pool));
    setQuestionNum(1);
    setHistory([]);
  }, [pool, attemptId, questionNum, currentQuestion, lang, saveEvent]);

  return (
    <div className="min-h-screen bg-background flex flex-col overflow-y-auto">
      <header className="px-6 pt-8 pb-4">
        <motion.h1
          className="text-2xl font-display font-semibold text-center text-foreground"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {t("{x} Quiz", { x: t(labels.label) })}
        </motion.h1>
        <p className="text-center text-muted-foreground text-sm mt-1">
          {t("Tap the one you prefer")}
        </p>
        <p className="text-center text-muted-foreground text-xs mt-2">
          {t("Quiz choices and response times are recorded anonymously to improve the quiz. No names or allergy details are collected.")}
        </p>
      </header>

      <div className="px-6">
        <ProgressBar current={questionNum} total={TOTAL_QUESTIONS} />
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-4">
        {!currentQuestion ? (
          <div className="w-full max-w-sm text-center space-y-3">
            <p className="text-foreground font-display text-xl">{t("No dishes left to compare")}</p>
            <p className="text-muted-foreground text-sm">
              {t("Your avoided ingredients rule out every option in this category. Try removing a few.")}
            </p>
          </div>
        ) : (
        <div className="relative w-full max-w-sm h-[500px]">
          <AnimatePresence mode="popLayout">
            {previewQuestion && (
              <SwipeCard
                key={`bg-${previewQuestion.id}`}
                optionA={previewQuestion.optionA}
                optionB={previewQuestion.optionB}
                onChoose={() => {}}
                isTop={false}
              />
            )}
            <SwipeCard
              key={`top-${currentQuestion.id}-${questionNum}`}
              optionA={currentQuestion.optionA}
              optionB={currentQuestion.optionB}
              onChoose={handleChoose}
              isTop={true}
            />

          </AnimatePresence>
        </div>
        )}
      </div>


      <div className="px-6 pb-4">
        <ActionButtons onUndo={handleUndo} canUndo={history.length > 0} />
      </div>

      <div className="px-6 pb-8 space-y-2">
        <Button
          variant="ghost"
          onClick={handleRestart}
          className="w-full text-muted-foreground hover:text-foreground"
        >
          {t("Take quiz again")}
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            if (choiceGate.current.isLocked()) return;
            recordEvent('left');
            navigate('/categories', { state: { allergies, eatingStyles, blockedIngredients } });
          }}
          className="w-full text-muted-foreground hover:text-foreground"
        >
          {t("← Back to categories")}
        </Button>
      </div>
    </div>
  );
};

export default Quiz;
