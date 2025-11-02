import React from 'react';

type FeedbackProps = {
  msg: string;
  colorClass: string;
  correctAnswer: number | null;
};

const Feedback: React.FC<FeedbackProps> = ({
  msg,
  colorClass,
  correctAnswer,
}) => {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={`text-3xl font-semibold ${colorClass}`}>{msg}</div>
      {correctAnswer !== null && (
        <div className="text-slate-700 text-lg">
          La bonne réponse était :{' '}
          <span className="font-bold">{correctAnswer}</span>
        </div>
      )}
    </div>
  );
};

export default Feedback;
