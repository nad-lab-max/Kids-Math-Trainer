import React, { useRef, useEffect } from 'react';
import { useSRS } from '../hooks/useSRS';
import ProgressBar from './ProgressBar';
import Feedback from './Feedback';

type MathTrainerProps = {
  playerName: string;
  onLogout: () => void;
};

const MathTrainer: React.FC<MathTrainerProps> = ({ playerName, onLogout }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const {
    levelLabel,
    masteryPct,
    currentCard,
    userAnswer,
    setUserAnswer,
    onSubmit,
    feedbackMsg,
    feedbackColor,
    feedbackCorrectAnswer,
    timeDoneStr,
    timeTotalStr,
    progressPctDay,
    statsReviewed,
    statsCorrect,
    isLoadingCard,
  } = useSRS(playerName);

  useEffect(() => {
    if (currentCard && inputRef.current) {
      inputRef.current.focus();
    }
  }, [currentCard]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 text-slate-900">
      <div className="max-w-5xl mx-auto p-6 flex flex-col gap-6">
        {/* Header */}
        <header className="text-center flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex-1"></div>
            <div className="flex-1">
              <h1 className="text-3xl font-bold">
                Entraînement SRS – Additions & Soustractions
              </h1>
              <div className="mt-2 inline-block rounded-xl bg-white/80 px-4 py-2 text-sm font-medium text-slate-700 shadow">
                {levelLabel}
              </div>
            </div>
            <div className="flex-1 flex justify-end">
              <button
                onClick={onLogout}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium shadow hover:bg-slate-200"
                title="Changer de joueur"
              >
                Changer de joueur
              </button>
            </div>
          </div>

          {/* Barre de maîtrise du niveau actuel */}
          <div className="max-w-md mx-auto w-full">
            <ProgressBar
              label="Maîtrise du niveau"
              percent={masteryPct}
              colorClass="bg-emerald-500"
            />
          </div>
        </header>

        {/* Zone d'entraînement */}
        <section className="p-6 rounded-2xl bg-white shadow-md text-center">
          {feedbackMsg ? (
            <Feedback
              msg={feedbackMsg}
              colorClass={feedbackColor ?? ''}
              correctAnswer={feedbackCorrectAnswer}
            />
          ) : currentCard ? (
            <>
              <div className="text-6xl font-semibold mb-6 select-none">
                {currentCard.a} {currentCard.op} {currentCard.b} = ?
              </div>

              <input
                ref={inputRef}
                type="number"
                className="w-40 text-center text-3xl px-3 py-2 rounded-2xl border border-slate-300 mb-4 focus:outline-none focus:ring-2 focus:ring-slate-400"
                value={userAnswer}
                placeholder="Réponse"
                onChange={(e) => setUserAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onSubmit();
                  }
                }}
              />

              <button
                onClick={onSubmit}
                className="px-6 py-3 rounded-2xl bg-slate-900 text-white font-semibold shadow hover:bg-slate-700"
              >
                Valider
              </button>
            </>
          ) : (
            <p className="text-slate-600">
              {isLoadingCard
                ? 'Chargement du calcul...'
                : 'Patiente un instant...'}
            </p>
          )}
        </section>

        {/* Zone progression du jour */}
        <section className="rounded-2xl bg-white shadow p-4">
          <div className="flex items-center justify-between mb-2 text-sm text-slate-600">
            <div>Temps aujourd&apos;hui</div>
            <div className="font-semibold text-slate-800">
              {timeDoneStr} / {timeTotalStr}
            </div>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
            <div
              className="bg-slate-800 h-3"
              style={{ width: `${progressPctDay}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 text-sm text-slate-700">
            <div className="text-center">
              <div className="text-xs text-slate-500">Revues</div>
              <div className="text-lg font-semibold">{statsReviewed}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-slate-500">Correctes</div>
              <div className="text-lg font-semibold">{statsCorrect}</div>
            </div>
          </div>
        </section>

        <footer className="text-center text-xs text-slate-500">
          Joueur : {playerName} · Algorithme inspiré de FSRS · Données stockées
          en local et (si configuré) dans le cloud
        </footer>
      </div>
    </div>
  );
};

export default MathTrainer;
