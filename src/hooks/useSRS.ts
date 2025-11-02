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

const FEEDBACK_MS_CORRECT = 1000; // 'Bravo' ~1s
const FEEDBACK_MS_INCORRECT = 2000; // mauvaise réponse ~2s (mets 3000 si tu veux ~3s)

// --------- petites utilitaires ---------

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

// reset stats du jour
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

// auto-rating basé sur justesse + vitesse
// 0 = Encore (faux), 1 = Difficile, 2 = Moyen, 3 = Facile
function autoRate(correct: boolean, responseTimeSec: number): 0 | 1 | 2 | 3 {
  if (!correct) return 0;
  if (responseTimeSec <= 3) return 3;
  if (responseTimeSec <= 6) return 2;
  if (responseTimeSec <= 12) return 1;
  return 1;
}

// pas de 0 (on commence à 1)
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
      if (add) {
        pushCard(a, b, '+');
      }
      if (sub && a >= b) {
        pushCard(a, b, '-');
      }
    }
  }
  return out;
}

// notion de difficulté pour décider du niveau : a+b
function difficultyScore(card: Card) {
  return card.a + card.b;
}

// carte maîtrisée ?
function isMastered(card: Card) {
  if (card.seenCount < 3) return false;
  if (card.correctCount === 0) return false;
  return card.correctCount / card.seenCount >= 0.8;
}

// débloquer le niveau suivant ?
function shouldUnlockNextLevel(levelIdx: number, cards: Card[]) {
  const threshold = LEVEL_THRESHOLDS[levelIdx];
  const inLevel = cards.filter((c) => difficultyScore(c) <= threshold);
  if (inLevel.length === 0) return false;

  const mastered = inLevel.filter(isMastered);
  const ratio = mastered.length / inLevel.length;
  return ratio >= 0.8;
}

// piocher au hasard
function pickRandom<T>(arr: T[]): T | null {
  if (arr.length === 0) return null;
  const idx = Math.floor(Math.random() * arr.length);
  return arr[idx];
}

// choisir la prochaine carte SRS
function pickNextCard(cards: Card[], unlockedLevel: number): Card | null {
  const now = nowMs();
  const levelThreshold = LEVEL_THRESHOLDS[unlockedLevel];

  // on ne prend que les cartes du niveau actuel
  const activeCards = cards.filter((c) => difficultyScore(c) <= levelThreshold);
  if (activeCards.length === 0) return null;

  // 1. cartes "due" (à réviser maintenant)
  const dueCards = activeCards.filter((c) => c.dueAt <= now);
  if (dueCards.length > 0) {
    return pickRandom(dueCards); // mélange aléatoire
  }

  // 2. sinon, carte la plus fragile (plus faible R)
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

// pour la barre de progression du niveau actuel
function masteryRatio(cards: Card[], levelIdx: number) {
  const threshold = LEVEL_THRESHOLDS[levelIdx];
  const inLevel = cards.filter((c) => difficultyScore(c) <= threshold);
  if (inLevel.length === 0) return 0;
  const mastered = inLevel.filter(isMastered);
  return mastered.length / inLevel.length;
}

// label d'affichage pour le niveau
function levelLabelFromUnlockedLevel(idx: number) {
  if (idx === 0) return 'Niveau 1 : sommes ≤ 5';
  if (idx === 1) return 'Niveau 2 : sommes ≤ 10';
  if (idx === 2) return 'Niveau 3 : sommes ≤ 20';
  return 'Niveau 4 : toutes les opérations';
}

// --------- LE HOOK PRINCIPAL ---------

export function useSRS(playerName: string) {
  const [config, setConfig] = useState<ConfigState>(DEFAULT_CONFIG);
  const [cards, setCards] = useState<Card[]>([]);
  const [stats, setStats] = useState<SessionStats>(makeEmptyStats());

  // IMPORTANT : nouveau flag
  // tant que isReady = false, on NE sauvegarde PAS encore le profil
  const [isReady, setIsReady] = useState(false);

  // carte affichée en ce moment
  const [current, setCurrent] = useState<Card | null>(null);

  // réponse entrée par l'enfant
  const [userAnswer, setUserAnswer] = useState('');

  // === SAVE BOOST FLAGS ===
  const requestImmediateSaveRef = useRef(false); // demande un save cloud immédiat
  const sessionEndSavedRef = useRef(false); // évite double save en fin de session

  // chrono réponse
  const answerStartRef = useRef<number | null>(null);

  // feedback visuel
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [feedbackColor, setFeedbackColor] = useState<string | null>(null);
  const [feedbackCorrectAnswer, setFeedbackCorrectAnswer] = useState<
    number | null
  >(null);

  // CHARGEMENT INITIAL (local ou cloud)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const loaded = await loadProfile(playerName);
      if (cancelled) return;

      if (loaded) {
        // reset stats du jour si on a changé de jour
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
        // première fois : on fabrique le deck
        const fresh = makeDeck(
          DEFAULT_CONFIG.numberRange,
          DEFAULT_CONFIG.includeAddition,
          DEFAULT_CONFIG.includeSubtraction
        );
        setConfig(DEFAULT_CONFIG);
        setCards(fresh);
        setStats(makeEmptyStats());
      }

      // à partir de maintenant, l'état est valide -> on peut sauvegarder automatiquement
      setIsReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [playerName]);

  // SAUVEGARDE AUTO (localStorage + Firestore)
  // On NE SAUVEGARDE que si isReady === true
  useEffect(() => {
    if (!isReady) return;
    const st: SaveState = { config, cards, stats };
    const immediate = requestImmediateSaveRef.current; // consomme le jeton si présent
    requestImmediateSaveRef.current = false;
    saveProfile(playerName, st, { immediate });
  }, [isReady, config, cards, stats, playerName]);

  // TIMER quotidien (minutes/jour)
  useEffect(() => {
    const tick = setInterval(() => {
      // Pause du minuteur quand un feedback est affiché
      if (feedbackMsg) return;
      setStats((s) => {
        if (s.sessionStartedAt == null) return s;
        const dailyTarget = config.minutesPerDay * 60;
        if (s.sessionSecondsToday >= dailyTarget) return s;
        return {
          ...s,
          sessionSecondsToday: s.sessionSecondsToday + 1,
        };
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [config.minutesPerDay, feedbackMsg]);

  // démarrage auto de la session si on a encore du temps aujourd'hui
  const secondsRemaining = Math.max(
    0,
    config.minutesPerDay * 60 - stats.sessionSecondsToday
  );
  useEffect(() => {
    if (stats.sessionStartedAt == null && secondsRemaining > 0) {
      setStats((s) => ({ ...s, sessionStartedAt: nowMs() }));
    }
  }, [secondsRemaining, stats.sessionStartedAt]);

  // Fin de session du jour -> forcer un save cloud immédiat (une seule fois)
  useEffect(() => {
    if (secondsRemaining === 0 && !sessionEndSavedRef.current) {
      sessionEndSavedRef.current = true;
      requestImmediateSaveRef.current = true;
    }
    if (secondsRemaining > 0 && sessionEndSavedRef.current) {
      sessionEndSavedRef.current = false;
    }
  }, [secondsRemaining]);

  // calcul de la prochaine carte
  const nextCard = useMemo(() => {
    return pickNextCard(cards, config.unlockedLevel);
  }, [cards, config.unlockedLevel]);

  // quand on n'a pas de carte affichée ET pas en train d'afficher le feedback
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

    // maj carte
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

    // stats globales
    const newStats: SessionStats = {
      ...stats,
      reviewedToday: stats.reviewedToday + 1,
      correctToday: stats.correctToday + (correct ? 1 : 0),
    };

    // déblocage du niveau suivant si 80% maîtrisé
    let newConfig: ConfigState = { ...config };
    if (
      config.unlockedLevel < LEVEL_THRESHOLDS.length - 1 &&
      shouldUnlockNextLevel(config.unlockedLevel, newCards)
    ) {
      newConfig = {
        ...newConfig,
        unlockedLevel: config.unlockedLevel + 1,
      };
      // -> pousse une sauvegarde cloud immédiate au prochain cycle
      requestImmediateSaveRef.current = true;
    }

    // feedback visuel
    if (correct) {
      setFeedbackMsg('👏 Bravo !');
      setFeedbackColor('text-green-600');
      setFeedbackCorrectAnswer(null);
    } else {
      setFeedbackMsg('❌ Essaie encore 😅');
      setFeedbackColor('text-red-600');
      setFeedbackCorrectAnswer(current.answer);
    }

    // applique les changements
    setCards(newCards);
    setStats(newStats);
    setConfig(newConfig);
    setCurrent(null);

    // on efface le feedback au bout de X ms (selon succès/erreur)
    setTimeout(
      () => {
        setFeedbackMsg(null);
        setFeedbackColor(null);
        setFeedbackCorrectAnswer(null);
      },
      correct ? FEEDBACK_MS_CORRECT : FEEDBACK_MS_INCORRECT
    );
  }

  // % du temps quotidien fait aujourd'hui
  const progressPctDay = useMemo(() => {
    const done = config.minutesPerDay * 60 - secondsRemaining;
    const total = Math.max(1, config.minutesPerDay * 60);
    const ratio = done / total;
    return clamp(ratio, 0, 1) * 100;
  }, [config.minutesPerDay, secondsRemaining]);

  // % de maîtrise du niveau courant
  const masteryPct = useMemo(() => {
    return masteryRatio(cards, config.unlockedLevel) * 100;
  }, [cards, config.unlockedLevel]);

  const levelLabel = levelLabelFromUnlockedLevel(config.unlockedLevel);

  const timeDoneStr = formatMMSS(config.minutesPerDay * 60 - secondsRemaining);
  const timeTotalStr = formatMMSS(config.minutesPerDay * 60);

  const isLoadingCard = !current && !feedbackMsg;

  return {
    // infos niveau / progression
    levelLabel,
    masteryPct,

    // carte courante
    currentCard: current,

    // saisie réponse
    userAnswer,
    setUserAnswer,

    // submit actuel
    onSubmit,

    // feedback affiché
    feedbackMsg,
    feedbackColor,
    feedbackCorrectAnswer,

    // temps quotidien
    timeDoneStr,
    timeTotalStr,
    progressPctDay,

    // stats du jour
    statsReviewed: stats.reviewedToday,
    statsCorrect: stats.correctToday,

    // état visuel
    isLoadingCard,
  };
}
