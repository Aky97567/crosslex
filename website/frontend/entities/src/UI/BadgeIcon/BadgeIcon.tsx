import React from 'react';

type Props = {
  earned: boolean;
  name: string;
  days: number;
};

const BadgeIcon: React.FC<Props> = ({ earned, name, days }) => (
  <div
    className={`flex flex-col items-center gap-5 ${earned ? 'opacity-100' : 'opacity-30'}`}
  >
    <div
      className={`flex h-60 w-60 items-center justify-center rounded-full border-2 text-sm font-bold ${
        earned
          ? 'border-brand bg-brand text-text-cta'
          : 'border-brand bg-transparent text-text'
      }`}
    >
      {days >= 1000 ? '1k' : days >= 100 ? days : days + 'd'}
    </div>
    <span className="text-sm text-text">{name}</span>
  </div>
);

export { BadgeIcon };
