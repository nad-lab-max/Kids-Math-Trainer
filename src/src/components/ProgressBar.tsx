import React from 'react';

type ProgressBarProps = {
  label: string;
  percent: number; // 0..100
};
const clamp = (n:number)=>Math.max(0,Math.min(100,n));
const ProgressBar: React.FC<ProgressBarProps> = ({ label, percent }) => {
  const p = clamp(percent);
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2 text-sm" style={{color:'var(--muted)'}}>
        <span>{label}</span>
        <span className="font-semibold" style={{color:'var(--text)'}}>{Math.round(p)}%</span>
      </div>
      <div className="kmt-progress" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100}>
        <div className="fill" style={{ width: `${p}%` }} />
      </div>
    </div>
  );
};
export default ProgressBar;
