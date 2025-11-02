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
    <div className="kmt-wrapper">
      <div className="max-w-5xl mx-auto p-6 flex flex-col gap-6">
        {/* Header */}
        <header className="kmt-header"><div className="kmt-h-left">{levelLabel}</div><div className="kmt-h-center"></div><div className="kmt-h-right"><span>{timeDoneStr} / {timeTotalStr}</span><button onClick={onLogout} className="kmt-btn kmt-btn-outline kmt-btn-small">Déconnexion</button></div></header>

        {/* Zone d'entraînement */}
        <section className="kmt-card text-center">
          {feedbackMsg ? (
            <Feedback
              msg={feedbackMsg}
              colorClass={feedbackColor ?? ''}
              correctAnswer={feedbackCorrectAnswer}
            />
          ) : currentCard ? (
            <>
              <div className="kmt-operation">
                {currentCard.a} {currentCard.op} {currentCard.b} = ?
              </div>

              <input inputMode="numeric" pattern="[0-9]*" enterKeyHint="done" autoComplete="one-time-code" autoCapitalize="off" autoCorrect="off"
                ref={inputRef}
                type="number"
                className="kmt-answer w-40 text-center text-3xl px-3 py-2 rounded-2xl border border-slate-300 mb-4 focus:outline-none focus:ring-2 focus:ring-slate-400"
                value={userAnswer}
                placeholder="Réponse"
                onChange={(e) => setUserAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onSubmit();
                  }
                }}
              />

              <button onClick={onSubmit} className="kmt-btn kmt-btn-primary"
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
          en local et (si configuré) dans le cloud
        </footer>
      </div>
    </div>
  );
};

export default MathTrainer;
