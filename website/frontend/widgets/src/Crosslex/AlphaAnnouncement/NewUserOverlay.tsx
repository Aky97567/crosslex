import React, { useState } from 'react';
import { Card, SelectableCard, ModalOverlay } from '@whitelotus/front-shared';
import {
  writeActiveLevel,
  writeLevelSelected,
  ActiveLevel,
} from '@whitelotus/front-features';
import { ChangelogEntry } from './changelog';

const STORAGE_KEY = 'crosslex:seen_build';
const ctaButton =
  'bg-brand border-2 border-brand rounded-md text-text-cta px-40 py-10 transition-colors duration-300 disabled:opacity-40 disabled:cursor-not-allowed';

type Props = { entry: ChangelogEntry; buildId: string; onDismiss: () => void };

const NewUserOverlay: React.FC<Props> = ({ entry, buildId, onDismiss }) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [selectedLevel, setSelectedLevel] = useState<ActiveLevel | null>(null);

  const handleNext = () => {
    if (!selectedLevel) return;
    writeActiveLevel(selectedLevel);
    setStep(2);
  };

  const handleCta = () => {
    writeLevelSelected();
    try {
      localStorage.setItem(STORAGE_KEY, buildId);
    } catch {}
    onDismiss();
  };

  return (
    <ModalOverlay>
      {step === 1 ? (
        <Card heading={{ level: 'h1', text: "What's your German level?" }}>
          <p className="mb-20 text-sm text-text opacity-70">
            We'll match your word pool to your level. You can change this later
            in Settings.
          </p>
          <div className="mb-30 flex flex-col gap-10">
            <SelectableCard
              active={selectedLevel === 'a1'}
              onClick={() => setSelectedLevel('a1')}
            >
              <span className="block font-semibold">A1</span>
              <span className="text-sm opacity-70">Getting started</span>
            </SelectableCard>
            <SelectableCard
              active={selectedLevel === 'a2'}
              onClick={() => setSelectedLevel('a2')}
            >
              <span className="block font-semibold">A2</span>
              <span className="text-sm opacity-70">Everyday basics</span>
            </SelectableCard>
            <SelectableCard
              active={selectedLevel === 'b1'}
              onClick={() => setSelectedLevel('b1')}
            >
              <span className="block font-semibold">B1</span>
              <span className="text-sm opacity-70">Confident speaker</span>
            </SelectableCard>
            <SelectableCard
              active={selectedLevel === 'b2'}
              onClick={() => setSelectedLevel('b2')}
            >
              <span className="block font-semibold">B2</span>
              <span className="text-sm opacity-70">Advanced fluency</span>
            </SelectableCard>
          </div>
          <div className="flex justify-center">
            <button
              className={ctaButton}
              onClick={handleNext}
              disabled={selectedLevel === null}
            >
              Next →
            </button>
          </div>
        </Card>
      ) : (
        <Card heading={{ level: 'h1', text: entry.newUser.heading }}>
          <p className="mb-30 text-text">{entry.newUser.body}</p>
          <div className="flex justify-center">
            <button className={ctaButton} onClick={handleCta}>
              {entry.newUser.cta}
            </button>
          </div>
        </Card>
      )}
    </ModalOverlay>
  );
};

export { NewUserOverlay };
