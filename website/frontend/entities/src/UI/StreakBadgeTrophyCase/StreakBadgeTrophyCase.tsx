import React, { useState } from 'react';
import { BADGES, StreakBadge } from '@whitelotus/front-shared';
import { BadgeIcon } from '../BadgeIcon';

type Props = {
  earnedBadges: StreakBadge[];
};

const StreakBadgeTrophyCase: React.FC<Props> = ({ earnedBadges }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mt-20 border-t-2 border-brand pt-15">
      <button
        onClick={() => setExpanded(p => !p)}
        className="flex w-full items-center justify-between text-left"
      >
        <span className="text-sm font-semibold text-text opacity-70">
          Badges {earnedBadges.length > 0 && `(${earnedBadges.length} earned)`}
        </span>
        <span className="text-sm text-text opacity-50">
          {expanded ? '▴' : '▾'}
        </span>
      </button>
      {expanded && (
        <div className="mt-15 flex flex-wrap justify-center gap-20">
          {BADGES.map(badge => (
            <BadgeIcon
              key={badge.days}
              earned={earnedBadges.some(b => b.days === badge.days)}
              name={badge.name}
              days={badge.days}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export { StreakBadgeTrophyCase };
