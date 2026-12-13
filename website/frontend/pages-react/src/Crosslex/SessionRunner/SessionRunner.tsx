import React, { useRef, useState } from 'react';
import {
  sampleLearnPageContentList,
  SampleContentKey,
} from '@whitelotus/mock-test';
import { SessionFilter } from '@whitelotus/front-features';
import {
  SessionProgressBar,
  KnownWordDialog,
} from '@whitelotus/front-entities';
import {
  useSessionTimer,
  useInactivityTimer,
  useSessionState,
  useCrosslexStorage,
  useCoachMark,
  RunnerStats,
} from '@whitelotus/front-features';
import { SessionCardRenderer } from './SessionCardRenderer/SessionCardRenderer';
import { SessionFooter } from './SessionFooter/SessionFooter';

type Props = {
  sessionId: number;
  durationMinutes: number;
  sessionFilter?: SessionFilter;
  onComplete: (stats: RunnerStats) => void;
};

const SessionRunner: React.FC<Props> = ({
  sessionId,
  durationMinutes,
  sessionFilter,
  onComplete,
}) => {
  const {
    sessionTimeout,
    hardcoreMode,
    knownWordConfirmed,
    addKnownWord,
    writeKnownWordConfirmed,
    autoAdvanceCorrectSeconds,
    autoAdvanceWrongSeconds,
  } = useCrosslexStorage();

  const durationMs = durationMinutes * 60 * 1000;
  const sessionTimeoutMs = useRef(sessionTimeout * 60 * 1000);

  const { elapsed, startedAt } = useSessionTimer(durationMs);

  const {
    runner,
    answered,
    reviewWordKey,
    setReviewWordKey,
    pendingKnownWordKey,
    setPendingKnownWordKey,
    handleAnswer,
    advance,
  } = useSessionState({
    sessionId,
    durationMs,
    sessionFilter,
    onComplete,
    startedAt,
  });

  const runnerRef = useRef(runner);
  runnerRef.current = runner;

  const { resetInactivityTimer } = useInactivityTimer(
    sessionTimeoutMs.current,
    () => {
      const r = runnerRef.current;
      onComplete({
        wordsNew: r.wordsNew,
        wordsReviewed: r.wordsReviewed,
        cardsDone: r.cardsDone,
        correctCount: r.correctCount,
      });
    },
  );

  const onAnswer = (correct: boolean) => {
    resetInactivityTimer();
    handleAnswer(correct);
  };

  const flipCardOpenRef = useRef(false);
  const pendingAdvanceRef = useRef<{
    correct: boolean | null;
    retryCard?: Parameters<typeof advance>[1];
  } | null>(null);
  const [flipCardCloseSignal, setFlipCardCloseSignal] = useState(0);

  const handleFlipCardOpenChange = (isOpen: boolean) => {
    flipCardOpenRef.current = isOpen;
  };

  const handleFlipCardClosed = () => {
    const pending = pendingAdvanceRef.current;
    if (!pending) return;
    pendingAdvanceRef.current = null;
    resetInactivityTimer();
    advance(pending.correct, pending.retryCard);
  };

  const onAdvance: typeof advance = (correct, retryCard) => {
    if (flipCardOpenRef.current) {
      pendingAdvanceRef.current = { correct, retryCard };
      setFlipCardCloseSignal(s => s + 1);
      return;
    }
    resetInactivityTimer();
    advance(correct, retryCard);
  };

  const wordContent =
    sampleLearnPageContentList[runner.wordKey as SampleContentKey]?.content;
  const reviewContent = reviewWordKey
    ? (sampleLearnPageContentList[reviewWordKey as SampleContentKey]?.content ??
      null)
    : null;

  const isWordIntroCard = runner.cardType === 'wordIntro' && !reviewContent;
  const isExerciseCard = runner.cardType !== 'wordIntro' && !reviewContent;

  const {
    hasBeenDismissed: wordIntroMarkDismissed,
    dismiss: dismissWordIntroMark,
  } = useCoachMark('first-word-intro');
  const {
    hasBeenDismissed: exerciseMarkDismissed,
    dismiss: dismissExerciseMark,
  } = useCoachMark('first-exercise');
  const { hasBeenDismissed: wrongMarkDismissed, dismiss: dismissWrongMark } =
    useCoachMark('first-wrong-answer');

  return (
    <div className="mx-auto max-w-4xl px-20 py-20 pb-[120px]">
      <SessionProgressBar elapsed={elapsed} durationMs={durationMs} />

      <SessionCardRenderer
        runner={runner}
        wordContent={wordContent}
        reviewContent={reviewContent}
        reviewWordKey={reviewWordKey}
        onAnswer={onAnswer}
        hardcoreMode={hardcoreMode}
        closeFlipCardSignal={flipCardCloseSignal}
        onFlipCardClosed={handleFlipCardClosed}
        onFlipCardOpenChange={handleFlipCardOpenChange}
      />

      <SessionFooter
        cardType={runner.cardType}
        wordKey={runner.wordKey}
        answered={answered}
        isReviewing={!!reviewContent}
        isWordIntroCard={isWordIntroCard}
        isExerciseCard={isExerciseCard}
        onAdvance={onAdvance}
        autoAdvanceCorrectSeconds={autoAdvanceCorrectSeconds}
        autoAdvanceWrongSeconds={autoAdvanceWrongSeconds}
        onReviewWord={() => setReviewWordKey(runner.wordKey)}
        onEndSession={() =>
          onComplete({
            wordsNew: runner.wordsNew,
            wordsReviewed: runner.wordsReviewed,
            cardsDone: runner.cardsDone,
            correctCount: runner.correctCount,
          })
        }
        onAlreadyKnow={() => {
          resetInactivityTimer();
          if (knownWordConfirmed) {
            addKnownWord(runner.wordKey);
            onAdvance(null);
          } else {
            setPendingKnownWordKey(runner.wordKey);
          }
        }}
        wordIntroMark={{
          hasBeenDismissed: wordIntroMarkDismissed,
          dismiss: dismissWordIntroMark,
        }}
        exerciseMark={{
          hasBeenDismissed: exerciseMarkDismissed,
          dismiss: dismissExerciseMark,
        }}
        wrongMark={{
          hasBeenDismissed: wrongMarkDismissed,
          dismiss: dismissWrongMark,
        }}
      />

      {pendingKnownWordKey && (
        <KnownWordDialog
          onConfirm={dontShowAgain => {
            addKnownWord(pendingKnownWordKey);
            if (dontShowAgain) writeKnownWordConfirmed();
            setPendingKnownWordKey(null);
            onAdvance(null);
          }}
          onCancel={() => setPendingKnownWordKey(null)}
        />
      )}
    </div>
  );
};

export { SessionRunner };
