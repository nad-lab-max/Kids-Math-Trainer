export type Op = '+' | '-';

export type Card = {
  id: string;
  a: number;
  b: number;
  op: Op;
  answer: number;
  S: number; // stabilité (jours)
  D: number; // difficulté (1..10)
  reps: number;
  lapses: number;
  dueAt: number;
  lastReview?: number;
  seenCount: number; // combien de fois cette carte a été vue
  correctCount: number; // combien de fois elle a été réussie
};

export type SessionStats = {
  sessionStartedAt: number | null;
  sessionSecondsToday: number;
  reviewedToday: number;
  correctToday: number;
};

export type ConfigState = {
  minutesPerDay: number;
  numberRange: number;
  includeSubtraction: boolean;
  includeAddition: boolean;
  desiredRetention: number;
  minIntervalHours: number;
  unlockedLevel: number; // 0=≤5, 1=≤10, 2=≤20, 3=tout
};

export type SaveState = {
  config: ConfigState;
  cards: Card[];
  stats: SessionStats;
};

// Niveaux de difficulté: basé sur a+b
// Niveau 0: a+b ≤ 5
// Niveau 1: a+b ≤ 10
// Niveau 2: a+b ≤ 20
// Niveau 3: tout le reste
export const LEVEL_THRESHOLDS = [5, 10, 20, Infinity];

// Valeurs par défaut
export const DEFAULT_CONFIG: ConfigState = {
  minutesPerDay: 10,
  numberRange: 10,
  includeSubtraction: true,
  includeAddition: true,
  desiredRetention: 0.9,
  minIntervalHours: 2 / 24,
  unlockedLevel: 0,
};
