import React from 'react';

type ProgressBarProps = {
  label: string;
  percent: number; // 0..100
  colorClass?: string; // ex: "bg-emerald-500"
};

const ProgressBar: React.FC<ProgressBarProps> = ({
  label,
  percent,
  colorClass,
}) => {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1 text-xs text-slate-600">
        <div>{label}</div>
        <div className="font-semibold text-slate-800">
          {Math.round(percent)}%
        </div>
      </div>
      <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
        <div
          className={`${colorClass ?? 'bg-slate-800'} h-3`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
