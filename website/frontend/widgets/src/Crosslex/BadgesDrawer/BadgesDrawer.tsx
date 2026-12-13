import React from 'react';
import {
  BADGES,
  getEarnedBadges,
  useCrosslexStorage,
} from '@whitelotus/front-features';
import { BadgeIcon } from '@whitelotus/front-entities';

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

const BadgesDrawer: React.FC<Props> = ({ isOpen, onClose }) => {
  const { streak } = useCrosslexStorage();
  const earnedBadges = streak ? getEarnedBadges(streak.bestCount) : [];
  const earnedDays = new Set(earnedBadges.map(b => b.days));

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-dark opacity-50"
          onClick={onClose}
        />
      )}
      <div
        className={`fixed top-0 right-0 z-40 flex h-full w-full flex-col border-l-2 border-brand bg-bg-l1 shadow-lg transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{ maxWidth: '380px' }}
      >
        <div className="flex h-60 shrink-0 items-center justify-between border-b-2 border-brand bg-bg-l2 px-20">
          <span className="font-semibold text-text">Badges</span>
          <button
            onClick={onClose}
            className="text-sm leading-none text-text transition-colors duration-200 hover:text-brand"
            aria-label="Close badges"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-20 py-30">
          {earnedBadges.length === 0 && (
            <p className="mt-40 text-center text-sm text-text opacity-50">
              Complete sessions to earn badges.
            </p>
          )}

          <div className="flex flex-col gap-30">
            {BADGES.map(badge => {
              const earned = earnedDays.has(badge.days);
              return (
                <div
                  key={badge.days}
                  className={`flex items-center gap-20 ${earned ? '' : 'opacity-30'}`}
                >
                  <BadgeIcon
                    earned={earned}
                    name={badge.name}
                    days={badge.days}
                  />
                  <div>
                    <p className="text-sm font-semibold text-text">
                      {badge.name}
                    </p>
                    <p className="text-sm text-text opacity-60">
                      {earned
                        ? badge.flavourText
                        : `Reach a ${badge.days}-day streak to unlock`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {streak && streak.bestCount > 0 && (
          <div className="shrink-0 border-t-2 border-brand bg-bg-l2 px-20 py-15">
            <p className="text-center text-sm text-text opacity-60">
              Best streak: {streak.bestCount} day
              {streak.bestCount !== 1 ? 's' : ''}
              {earnedBadges.length > 0 &&
                ` · ${earnedBadges.length} badge${earnedBadges.length !== 1 ? 's' : ''} earned`}
            </p>
          </div>
        )}
      </div>
    </>
  );
};

export { BadgesDrawer };
