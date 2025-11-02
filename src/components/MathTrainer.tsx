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
        <header className="kmt-header">
  <span>{levelLabel}</span>
  <span>{timeDoneStr} / {timeTotalStr}</span>
</header>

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

              <input autocorrect="off" autocapitalize="off" autocomplete="one-time-code" enterkeyhint="done" pattern="[0-9]*" inputmode="numeric"
                ref={inputRef}
                type="number"
                className="kmt-answer w-40 text-center text-3xl px-3 py-2 rounded-2xl border border-slate-300 mb-4 focus:outline-none focus:ring-2 focus:ring-slate-400 kmt-answer"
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

        <footer className="kmt-footer">
  <div className="kmt-progress" role="progressbar" aria-valuenow={progressPctDay} aria-valuemin={0} aria-valuemax={100}>
    <div className="fill" style={{ width: `${progressPctDay}%` }} />
  </div>
</footer>

        
      </div>
    </div>
  );
};

export default MathTrainer;
