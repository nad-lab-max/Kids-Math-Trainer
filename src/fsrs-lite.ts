import { Card } from './types';

// 0 = Encore (faux), 1 = Difficile, 2 = Moyen, 3 = Facile
export const fsrs = {
  RfromT: (tDays: number, S: number) => Math.exp(-tDays / Math.max(1e-6, S)),

  nextInterval: (S: number, retention = 0.9) => -S * Math.log(retention),

  update: (
    card: Card,
    rating: 0 | 1 | 2 | 3,
    responseTimeSec: number,
    retention = 0.9
  ) => {
    let { S, D } = card;

    const speedFactor =
      responseTimeSec <= 3 ? 1.1 : responseTimeSec <= 6 ? 1.05 : 1.0;

    if (rating === 0) {
      // Again / faux
      S = S * 0.7;
      D = Math.min(10, D + 0.6);
    } else if (rating === 1) {
      // Difficile
      S = S * 0.9 * speedFactor;
      D = Math.min(10, D + 0.2);
    } else if (rating === 2) {
      // Moyen
      S = S * 1.15 * speedFactor;
      D = Math.max(1, D - 0.15);
    } else {
      // Facile
      S = S * 1.3 * speedFactor;
      D = Math.max(1, D - 0.3);
    }

    const intervalDays = Math.max(0.05, fsrs.nextInterval(S, retention)); // ~1h mini
    return {
      S,
      D,
      dueAt: Date.now() + intervalDays * 24 * 60 * 60 * 1000,
    };
  },
};
