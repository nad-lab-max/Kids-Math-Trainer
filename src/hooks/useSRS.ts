import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Card,
  SessionStats,
  ConfigState,
  SaveState,
  DEFAULT_CONFIG,
  LEVEL_THRESHOLDS,
} from '../types';
import { fsrs } from '../fsrs-lite';
import { loadProfile, saveProfile } from '../services/storage';

const FEEDBACK_MS_CORRECT = 1000; // Bravo ~1s
const FEEDBACK_MS_INCORRECT = 2000; // Mauvaise réponse ~2s

// --------- utilitaires ---------
function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}
function nowMs() {
  return Date.now();
}
function daysToMs(days: number) {
  return days * 24 * 60 * 60 * 1000;
}
function msToSeconds(ms: number) {
  return Math.round(ms / 1000);
}
function formatMMSS(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const s = Math.floor(totalSeconds % 60)
    .toString()
    .padStart(2, '0');
  return `${m}:${s}`;
}

// stats du jour vides
function makeEmptyStats(): SessionStats {
  return {
    sessionStartedAt: null,
    sessionSecondsToday: 0,
    reviewedToday: 0,
    correctToday: 0,
  };
}
function sameDay(a: number, b: number) {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
}

// notation automatique
function autoRate(correct: boolean, responseTimeSec: number): 0 | 1 | 2 | 3 {
  if (!correct) return 0;
  if (responseTimeSec <= 3) return 3;
  if (responseTimeSec <= 6) return 2;
  if (responseTimeSec <= 12) return 1;
  return 1;
}

// génération du deck
function makeDeck(max: number, add: boolean, sub: boolean): Card[] {
  const out: Card[] = [];
  const pushCard = (a: number, b: number, op: '+' | '-') => {
    const id = `${a}${op}${b}`;
    const answer = op === '+' ? a + b : a - b;
    out.push({
      id,
      a,
      b,
      op,
      answer,
      S: 0.5,
      D: 6.0,
      reps: 0,
      lapses: 0,
      dueAt: nowMs(),
      seenCount: 0,
      correctCount: 0,
    });
  };
  for (let a = 1; a <= max; a++) {
    for (let b = 1; b <= max; b++) {
      if (add) pushCard(a, b, '+');
      if (sub && a >= b) pushCard(a, b, '-');
    }
  }
  return out;
}

function difficultyScore(card: Card) {
  return card.a + card.b;
}
function isMastered(card: Card) {
  if (card.seenCount < 3) return false;
  if (card.correctCount === 0) return false;
  return card.correctCount / card.seenCount >= 0.8;
}
function shouldUnlockNextLevel(levelIdx: number, cards: Card[]) {
  const threshold = LEVEL_THRESHOLDS[levelIdx];
  const inLevel = cards.filter((c) => difficultyScore(c) <= threshold);
  if (inLevel.length === 0) return false;
  const mastered = inLevel.filter(isMastered);
  return mastered.length / inLevel.length >= 0.8;
}
function pickRandom<T>(arr: T[]): T | null {
  if (arr.length === 0) return null;
  return arr[Math.floor(Math.random() * arr.length)];
}
function pickNextCard(cards: Card[], unlockedLevel: number): Card | null {
  const now = nowMs();
  const levelThreshold = LEVEL_THRESHOLDS[unlockedLevel];
  const activeCards = cards.filter((c) => difficultyScore(c) <= levelThreshold);
  if (activeCards.length === 0) return null;

  const dueCards = activeCards.filter((c) => c.dueAt <= now);
  if (dueCards.length > 0) return pickRandom(dueCards);

  let best: Card | null = null;
  let worstR = Infinity;
  for (const c of activeCards) {
    const tDays = (now - (c.lastReview ?? now)) / daysToMs(1);
    const R = fsrs.RfromT(Math.max(0, tDays), Math.max(0.1, c.S));
    if (R < worstR) {
      worstR = R;
      best = c;
    }
  }
  return best ?? activeCards[0] ?? null;
}

function masteryRatio(cards: Card[], levelIdx: number) {
  const threshold = LEVEL_THRESHOLDS[levelIdx];
  const inLevel = cards.filter((c) => difficultyScore(c) <= threshold);
  if (inLevel.length === 0) return 0;
  const mastered = inLevel.filter(isMastered);
  return mastered.length / inLevel.length;
}
function levelLabelFromUnlockedLevel(idx: number) {
  if (idx === 0) return 'Niveau 1 : sommes ≤ 5';
  if (idx === 1) return 'Niveau 2 : sommes ≤ 10';
  if (idx === 2) return 'Niveau 3 : sommes ≤ 20';
  return 'Niveau 4 : toutes les opérations';
}

// --------- HOOK PRINCIPAL ---------
export function useSRS(playerName: string) {
  const [config, setConfig] = useState<ConfigState>(DEFAULT_CONFIG);
  const [cards, setCards] = useState<Card[]>([]);
  const [stats, setStats] = useState<SessionStats>(makeEmptyStats());
  const [isReady, setIsReady] = useState(false);
  const [current, setCurrent] = useState<Card | null>(null);
  const [userAnswer, setUserAnswer] = useState('');

  const requestImmediateSaveRef = useRef(false);
  const sessionEndSavedRef = useRef(false);
  const answerStartRef = useRef<number | null>(null);

  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [feedbackColor, setFeedbackColor] = useState<string | null>(null);
  const [feedbackCorrectAnswer, setFeedbackCorrectAnswer] = useState<
    number | null
  >(null);

  // CHARGEMENT INITIAL
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const loaded = await loadProfile(playerName);
      if (cancelled) return;

      if (loaded) {
        let loadedStats = loaded.stats ?? makeEmptyStats();
        if (
          loadedStats.sessionStartedAt &&
          !sameDay(loadedStats.sessionStartedAt, nowMs())
        ) {
          loadedStats = makeEmptyStats();
        }
        setConfig(loaded.config ?? DEFAULT_CONFIG);
        setCards(
          (loaded.cards ?? []).map((c) => ({
            ...c,
            seenCount: c.seenCount ?? 0,
            correctCount: c.correctCount ?? 0,
          }))
        );
        setStats(loadedStats);
      } else {
        const fresh = makeDeck(
          DEFAULT_CONFIG.numberRange,
          DEFAULT_CONFIG.includeAddition,
          DEFAULT_CONFIG.includeSubtraction
        );
        setConfig(DEFAULT_CONFIG);
        setCards(fresh);
        setStats(makeEmptyStats());
      }

      setIsReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [playerName]);

  // SAUVEGARDE AUTO
  useEffect(() => {
    if (!isReady) return;
    const st: SaveState = { config, cards, stats };
    const immediate = requestImmediateSaveRef.current;
    requestImmediateSaveRef.current = false;
    saveProfile(playerName, st, { immediate });
  }, [isReady, config, cards, stats, playerName]);

  // TIMER (1s)
  useEffect(() => {
    const tick = setInterval(() => {
      if (feedbackMsg) return;
      setStats((s) => {
        if (s.sessionStartedAt == null) return s;
        const dailyTarget = config.minutesPerDay * 60;
        if (s.sessionSecondsToday >= dailyTarget) return s;
        return { ...s, sessionSecondsToday: s.sessionSecondsToday + 1 };
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [config.minutesPerDay, feedbackMsg]);

  // Démarrage auto
  const secondsRemaining = Math.max(
    0,
    config.minutesPerDay * 60 - stats.sessionSecondsToday
  );
  useEffect(() => {
    if (stats.sessionStartedAt == null && secondsRemaining > 0) {
      setStats((s) => ({ ...s, sessionStartedAt: nowMs() }));
    }
  }, [secondsRemaining, stats.sessionStartedAt]);

  // Fin de session -> save cloud immédiat
  useEffect(() => {
    if (secondsRemaining === 0 && !sessionEndSavedRef.current) {
      sessionEndSavedRef.current = true;
      requestImmediateSaveRef.current = true;
    }
    if (secondsRemaining > 0 && sessionEndSavedRef.current) {
      sessionEndSavedRef.current = false;
    }
  }, [secondsRemaining]);

  // Prochaine carte
  const nextCard = useMemo(
    () => pickNextCard(cards, config.unlockedLevel),
    [cards, config.unlockedLevel]
  );

  useEffect(() => {
    if (!current && nextCard && !feedbackMsg) {
      setCurrent(nextCard);
      setUserAnswer('');
      answerStartRef.current = nowMs();
    }
  }, [current, nextCard, feedbackMsg]);

  // Soumission de la réponse
  function onSubmit() {
    if (!current) return;
    const elapsedMs = nowMs() - (answerStartRef.current ?? nowMs());
    const elapsedSec = Math.max(0, msToSeconds(elapsedMs));

    const numeric = Number(userAnswer.trim());
    const correct = numeric === current.answer;
    const rating = autoRate(correct, elapsedSec);
    const updated = fsrs.update(
      current,
      rating,
      elapsedSec,
      config.desiredRetention
    );

    const newCards = cards.map((c) =>
      c.id === current.id
        ? {
            ...c,
            S: updated.S,
            D: updated.D,
            dueAt: updated.dueAt,
            reps: c.reps + 1,
            lapses: c.lapses + (rating === 0 ? 1 : 0),
            lastReview: nowMs(),
            seenCount: c.seenCount + 1,
            correctCount: c.correctCount + (correct ? 1 : 0),
          }
        : c
    );

    const newStats: SessionStats = {
      ...stats,
      reviewedToday: stats.reviewedToday + 1,
      correctToday: stats.correctToday + (correct ? 1 : 0),
    };

    let newConfig: ConfigState = { ...config };
    if (
      config.unlockedLevel < LEVEL_THRESHOLDS.length - 1 &&
      shouldUnlockNextLevel(config.unlockedLevel, newCards)
    ) {
      newConfig = { ...newConfig, unlockedLevel: config.unlockedLevel + 1 };
      requestImmediateSaveRef.current = true;

      // 🎉 petit feedback de progression
      setFeedbackMsg('🎉 Nouveau niveau débloqué !');
      setFeedbackColor('text-blue-600');
      setFeedbackCorrectAnswer(null);
    }

    if (correct) {
      setFeedbackMsg('👏 Bravo !');
      setFeedbackColor('text-green-600');
      setFeedbackCorrectAnswer(null);
    } else {
      setFeedbackMsg('❌ Essaie encore 😅');
      setFeedbackColor('text-red-600');
      setFeedbackCorrectAnswer(current.answer);
    }

    setCards(newCards);
    setStats(newStats);
    setConfig(newConfig);
    setCurrent(null);

    setTimeout(
      () => {
        setFeedbackMsg(null);
        setFeedbackColor(null);
        setFeedbackCorrectAnswer(null);
      },
      correct ? FEEDBACK_MS_CORRECT : FEEDBACK_MS_INCORRECT
    );
  }

  // % temps quotidien
  const progressPctDay = useMemo(() => {
    const done = stats.sessionSecondsToday;
    const total = Math.max(1, config.minutesPerDay * 60);
    return clamp(done / total, 0, 1) * 100;
  }, [config.minutesPerDay, stats.sessionSecondsToday]);

  // % maîtrise du niveau
  const masteryPct = useMemo(
    () => masteryRatio(cards, config.unlockedLevel) * 100,
    [cards, config.unlockedLevel]
  );

  const levelLabel = levelLabelFromUnlockedLevel(config.unlockedLevel);
  const timeDoneStr = formatMMSS(stats.sessionSecondsToday);
  const timeTotalStr = formatMMSS(config.minutesPerDay * 60);

  // ✅ fix: ne pas bloquer indéfiniment
  const isLoadingCard = !feedbackMsg && !current && cards.length > 0;

  return {
    levelLabel,
    masteryPct,
    currentCard: current,
    userAnswer,
    setUserAnswer,
    onSubmit,
    feedbackMsg,
    feedbackColor,
    feedbackCorrectAnswer,
    timeDoneStr,
    timeTotalStr,
    progressPctDay,
    statsReviewed: stats.reviewedToday,
    statsCorrect: stats.correctToday,
    isLoadingCard,
  };
}
