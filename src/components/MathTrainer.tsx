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
      {/* Header principal */}
      <header className="kmt-header">
  <div className="kmt-h-left flex flex-col items-start">
    <span className="font-semibold text-slate-800">{playerName}</span>
    <span className="text-sm text-slate-600">{levelLabel}</span>
  </div>

  <div className="kmt-h-center"></div>

  <div className="kmt-h-right gap-3">
    <span className="text-sm text-slate-600">{timeDoneStr} / {timeTotalStr}</span>
    <button
      onClick={onLogout}
      className="kmt-btn kmt-btn-outline kmt-btn-small"
    >
      Déconnexion
    </button>
  </div>
</header>


      {/* Contenu principal */}
      <main className="kmt-main">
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

              <div className="kmt-answer-row">
                <input
                  ref={inputRef}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  enterKeyHint="done"
                  autoComplete="one-time-code"
                  autoCapitalize="off"
                  autoCorrect="off"
                  type="number"
                  className="kmt-answer"
                  value={userAnswer}
                  placeholder="Réponse"
                  onChange={(e) => setUserAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') onSubmit();
                  }}
                />

                <button onClick={onSubmit} className="kmt-btn kmt-btn-primary">
                  Valider
                </button>
              </div>
            </>
          ) : (
            <p className="text-slate-600">
              {isLoadingCard
                ? 'Chargement du calcul...'
                : 'Patiente un instant...'}
            </p>
          )}
        </section>
      </main>

      {/* Section progression du jour */}
      <footer className="kmt-footer flex-col w-full">
        <div className="w-full">
          <div
            className="kmt-progress"
            role="progressbar"
            aria-valuenow={progressPctDay}
          >
            <div className="fill" style={{ width: `${progressPctDay}%` }} />
          </div>
          <div className="kmt-progress-label">
            {Math.round(progressPctDay)}%
          </div>
        </div>

        <div className="mt-3 w-full">
          <ProgressBar label="Maîtrise du niveau" percent={masteryPct} />
        </div>

        <div className="mt-3 flex justify-around text-sm text-slate-700">
          <div>
            <div className="text-xs text-slate-500">Revues</div>
            <div className="font-semibold">{statsReviewed}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Correctes</div>
            <div className="font-semibold">{statsCorrect}</div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default MathTrainer;
