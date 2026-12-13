import React from 'react';

const formatTime = (ms: number): string => {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
};

type Props = {
  elapsed: number;
  durationMs: number;
};

const SessionProgressBar: React.FC<Props> = ({ elapsed, durationMs }) => {
  const progressPct = Math.min(100, (elapsed / durationMs) * 100);

  return (
    <div className="mb-20 flex items-center gap-15">
      <span className="w-60 text-sm text-text tabular-nums">
        {formatTime(elapsed)}
      </span>
      <div className="h-6 flex-1 overflow-hidden rounded-full border border-brand bg-bg-l2">
        <div
          className="h-full bg-brand transition-all duration-1000"
          style={{ width: `${progressPct}%` }}
        />
      </div>
      <span className="w-60 text-right text-sm text-text tabular-nums">
        {formatTime(durationMs)}
      </span>
    </div>
  );
};

export { SessionProgressBar };
