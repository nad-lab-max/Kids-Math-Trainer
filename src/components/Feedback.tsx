import React from 'react';

type FeedbackProps = {
  msg: string;
  colorClass?: string;
  correctAnswer?: number | null;
};

/**
 * Composant Feedback
 * Affiche un message temporaire après chaque réponse (correcte ou non).
 * Design clair, centré et lisible sur mobile comme desktop.
 */
const Feedback: React.FC<FeedbackProps> = ({
  msg,
  colorClass,
  correctAnswer,
}) => {
  return (
    <div className="kmt-feedback text-center flex flex-col items-center justify-center min-h-[180px]">
      <p
        className={`text-4xl font-bold mb-3 transition-all duration-200 ${
          colorClass ?? 'text-slate-800'
        }`}
      >
        {msg}
      </p>

      {correctAnswer != null && (
        <div className="text-slate-600 text-xl mt-2">
          La bonne réponse était :{' '}
          <span className="font-bold text-slate-900">{correctAnswer}</span>
        </div>
      )}
    </div>
  );
};

export default Feedback;
