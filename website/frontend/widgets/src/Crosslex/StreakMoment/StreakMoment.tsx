import React, { useEffect, useMemo, useState } from 'react';
import Lottie from 'lottie-react';
import { Badge as BadgeType } from '@whitelotus/front-features';
import { BadgeIcon } from '@whitelotus/front-entities';

const FLAME_FILES = [
  '1df4b596-1182-11ee-9fc3-6f8d7094dc00.json',
  '2b610cec-116a-11ee-917e-5b9b6a234276.json',
  '2e866326-1170-11ee-b759-c34e30831483.json',
  'bbb0b112-bf19-411d-abf2-6380c736127d.json',
  'ecde336c-1152-11ee-94f8-13b2f86f8f07.json',
] as const;

export type FlameVariant = (typeof FLAME_FILES)[number];

const flameUrl = (file: string) =>
  `${import.meta.env.BASE_URL}lottie/flame/${file}`;

const useLottieData = (file: string) => {
  const [data, setData] = useState<object | null>(null);
  useEffect(() => {
    fetch(flameUrl(file))
      .then(r => r.json())
      .then(setData)
      .catch(() => setData(null));
  }, [file]);
  return data;
};

type FlameProps = { file: string; className?: string };

const FlameAnimation: React.FC<FlameProps> = ({ file, className }) => {
  const data = useLottieData(file);
  if (!data) return null;
  return <Lottie animationData={data} loop autoplay className={className} />;
};

type Screen = 'streak' | 'badge';

type Props = {
  streakCount: number;
  newBadge?: BadgeType;
  onContinue: () => void;
  flameVariant?: FlameVariant;
};

const StreakMoment: React.FC<Props> = ({
  streakCount,
  newBadge,
  onContinue,
  flameVariant,
}) => {
  const [screen, setScreen] = useState<Screen>('streak');

  const randomFile = useMemo(
    () =>
      flameVariant ??
      FLAME_FILES[Math.floor(Math.random() * FLAME_FILES.length)],
    // intentionally empty deps — pick once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const handleContinue = () => {
    if (screen === 'streak' && newBadge) {
      setScreen('badge');
    } else {
      onContinue();
    }
  };

  if (screen === 'badge' && newBadge) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-40 py-60 text-center">
        <div className="mb-30 animate-badge-reveal">
          <BadgeIcon earned days={newBadge.days} name={newBadge.name} />
        </div>
        <p className="mb-10 text-sm text-text opacity-60">Badge unlocked</p>
        <p className="mb-15 text-md font-bold text-text">{newBadge.name}</p>
        <p className="mb-50 max-w-[280px] text-sm text-text opacity-70">
          {newBadge.flavourText}
        </p>
        <button
          onClick={onContinue}
          className="rounded-md border-2 border-brand px-40 py-10 text-sm text-text transition-colors duration-300 hover:bg-brand-2"
        >
          Continue →
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-40 py-60 text-center">
      <FlameAnimation file={randomFile} className="mb-10 h-[160px] w-[160px]" />
      <p className="mb-10 animate-count-in text-lg font-bold text-text">
        {streakCount}
      </p>
      <p className="mb-10 text-md text-text">day streak</p>
      <p className="mb-50 text-sm text-text opacity-60">
        {streakCount === 1
          ? 'You started a streak.'
          : 'Keep showing up tomorrow.'}
      </p>
      <button
        onClick={handleContinue}
        className="rounded-md border-2 border-brand px-40 py-10 text-sm text-text transition-colors duration-300 hover:bg-brand-2"
      >
        {newBadge ? 'Next →' : 'Continue →'}
      </button>
    </div>
  );
};

export { StreakMoment, FLAME_FILES };
