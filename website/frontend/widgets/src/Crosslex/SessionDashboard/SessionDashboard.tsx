import React, { useState } from 'react';
import { Card, CoachMark, SelectableCard } from '@whitelotus/front-shared';
import {
  LearningRate,
  useCoachMark,
  WordTheme,
  SessionFilter,
  ActiveLevel,
  useCrosslexStorage,
} from '@whitelotus/front-features';
import {
  A1Words,
  A2Words,
  B1Words,
  B2Words,
  SampleContentKey,
  getThemesForPool,
  getWordPartOfSpeech,
} from '@whitelotus/mock-test';
import { WordMetricsPanel } from './WordMetricsPanel';

const PRIZE_COPY_ENABLED = true;

type RateOption = {
  value: LearningRate;
  label: string;
  subtitle: string;
};

const RATE_OPTIONS: RateOption[] = [
  {
    value: 'review',
    label: 'Review',
    subtitle: 'exercises only, no new words',
  },
  {
    value: 'easy',
    label: 'Easy',
    subtitle: 'mostly exercises, occasional new word',
  },
  {
    value: 'balanced',
    label: 'Balanced',
    subtitle: '~1 in 4 cards is a new word',
  },
  {
    value: 'intensive',
    label: 'Intensive',
    subtitle: '~1 in 2 cards is a new word',
  },
];

const THEME_LABELS: Record<WordTheme, string> = {
  transport: 'Transport',
  health: 'Health',
  daily_life: 'Daily Life',
  work: 'Work',
  bureaucracy: 'Bureaucracy',
  finance: 'Finance',
  timetable: 'Timetable (daily routine)',
  trennbar: 'Trennbar (separable)',
  reflexiv: 'Reflexiv (reflexive)',
  irregular: 'Irregular',
  irregular_comparison: 'Irregular comparison',
};

// Four filter clusters, replacing the old single "Theme" optgroup that mixed
// topics (daily_life, work...) with grammar categories (trennbar, irregular)
// and the hardcoded 'verbs_only' special case. Topic themes describe *what*
// a word is about; grammar themes describe *how* it inflects, scoped to one
// part of speech — so they're only useful alongside that part of speech's
// own filter, not mixed in with topics.
const TOPIC_THEMES: WordTheme[] = [
  'daily_life',
  'work',
  'bureaucracy',
  'finance',
  'health',
  'transport',
  'timetable',
];
const VERB_GRAMMAR_THEMES: WordTheme[] = ['trennbar', 'irregular', 'reflexiv'];
const ADJECTIVE_GRAMMAR_THEMES: WordTheme[] = ['irregular_comparison'];

const LEVEL_WORD_POOLS: Record<ActiveLevel, SampleContentKey[]> = {
  a1: A1Words,
  a2: A2Words,
  b1: B1Words,
  b2: B2Words,
};

const ctaButton =
  'bg-brand border-2 border-brand rounded-md text-text-cta px-40 py-10 transition-colors duration-300 w-full mt-20';

type Props = {
  onStart: (durationMinutes: number, filter: SessionFilter) => void;
  onWordClick?: (wordKey: string) => void;
  coachMarksEnabled?: boolean;
};

const SessionDashboard: React.FC<Props> = ({
  onStart,
  onWordClick,
  coachMarksEnabled = true,
}) => {
  const {
    wordsSeen: wordsSeenMap,
    activeLevel,
    learningRate: savedRate,
    sessionFilter: savedFilter,
    writeLearningRate,
    writeSessionFilter,
  } = useCrosslexStorage();
  const [duration, setDuration] = useState<number>(5);
  const {
    hasBeenDismissed: dashboardTipDismissed,
    dismiss: dismissDashboardTip,
  } = useCoachMark('dashboard-intro');
  const wordsSeenCount = Object.keys(wordsSeenMap).length;
  const canReview = wordsSeenCount >= 3;
  const [rate, setRate] = useState<LearningRate>(() =>
    (savedRate === 'review' || savedRate === 'easy') && !canReview
      ? 'balanced'
      : savedRate,
  );
  const wordPool = LEVEL_WORD_POOLS[activeLevel];
  const availableThemes = getThemesForPool(wordPool, 5);
  const topicOptions = TOPIC_THEMES.filter(t => availableThemes.includes(t));
  const verbGrammarOptions = VERB_GRAMMAR_THEMES.filter(t =>
    availableThemes.includes(t),
  );
  const adjectiveGrammarOptions = ADJECTIVE_GRAMMAR_THEMES.filter(t =>
    availableThemes.includes(t),
  );
  const hasVerbs = wordPool.some(w => getWordPartOfSpeech(w) === 'verb');
  const hasAdjectives = wordPool.some(
    w => getWordPartOfSpeech(w) === 'adjective',
  );
  const [filter, setFilter] = useState<SessionFilter>(savedFilter);
  const allWordsSeen = wordPool.every(key => key in wordsSeenMap);
  const showAllSeenNotice =
    allWordsSeen && (rate === 'balanced' || rate === 'intensive');
  const filteredRateOptions = RATE_OPTIONS.filter(opt => {
    if (opt.value === 'review' || opt.value === 'easy') return canReview;
    return true;
  });

  const handleRateChange = (next: LearningRate) => {
    setRate(next);
    writeLearningRate(next);
  };

  const handleFilterChange = (next: SessionFilter) => {
    setFilter(next);
    writeSessionFilter(next);
  };

  const handleDurationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const parsed = parseInt(e.target.value, 10);
    if (isNaN(parsed) || parsed < 1) {
      setDuration(1);
      return;
    }
    setDuration(Math.min(parsed, 120));
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-20 px-20 py-40">
      <WordMetricsPanel onWordClick={onWordClick} />
      <Card heading={{ level: 'h1', text: 'Start a session' }}>
        <div className="mb-30 flex flex-wrap items-start gap-30">
          <div>
            <label
              className="mb-10 block font-semibold text-text"
              htmlFor="session-duration"
            >
              Duration (minutes)
            </label>
            <input
              id="session-duration"
              type="number"
              min={1}
              max={120}
              value={duration}
              onChange={handleDurationChange}
              className="w-100 rounded-md border-2 border-brand bg-bg-l2 px-20 py-10 text-center text-text"
            />
          </div>
          <div className="self-stretch border-l-2 border-brand opacity-30" />
          <div>
            <label
              className="mb-10 block font-semibold text-text"
              htmlFor="session-filter"
            >
              Filter
            </label>
            <select
              id="session-filter"
              value={filter ?? ''}
              onChange={e =>
                handleFilterChange((e.target.value as SessionFilter) || null)
              }
              className="rounded-md border-2 border-brand bg-bg-l2 px-20 py-10 text-text"
            >
              <option value="">All words</option>
              {topicOptions.length > 0 && (
                <optgroup label="Topic">
                  {topicOptions.map(t => (
                    <option key={t} value={t}>
                      {THEME_LABELS[t]}
                    </option>
                  ))}
                </optgroup>
              )}
              {(hasVerbs || hasAdjectives) && (
                <optgroup label="Part of Speech">
                  {hasVerbs && <option value="verbs_only">Verbs only</option>}
                  {hasAdjectives && (
                    <option value="adjectives_only">Adjectives only</option>
                  )}
                </optgroup>
              )}
              {verbGrammarOptions.length > 0 && (
                <optgroup label="Verb Grammar">
                  {verbGrammarOptions.map(t => (
                    <option key={t} value={t}>
                      {THEME_LABELS[t]}
                    </option>
                  ))}
                </optgroup>
              )}
              {adjectiveGrammarOptions.length > 0 && (
                <optgroup label="Adjective Grammar">
                  {adjectiveGrammarOptions.map(t => (
                    <option key={t} value={t}>
                      {THEME_LABELS[t]}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>
          {/* Tablet: rate inline with duration + filter */}
          <div className="hidden self-stretch border-l-2 border-brand opacity-30 md:block lg:hidden" />
          <div className="hidden md:block lg:hidden">
            <label
              className="mb-10 block font-semibold text-text"
              htmlFor="session-rate-inline"
            >
              Learning rate
            </label>
            <select
              id="session-rate-inline"
              value={rate}
              onChange={e => handleRateChange(e.target.value as LearningRate)}
              className="rounded-md border-2 border-brand bg-bg-l2 px-20 py-10 text-text"
            >
              {filteredRateOptions.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} — {opt.subtitle}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="-mt-20 mb-30 text-sm text-text opacity-70">
          Shorter, frequent sessions beat long ones
        </p>

        {/* Mobile: rate dropdown standalone */}
        <div className="mb-10 md:hidden">
          <p className="mb-15 font-semibold text-text">Learning rate</p>
          <select
            className="w-full rounded-md border-2 border-brand bg-bg-l2 px-20 py-10 text-text"
            value={rate}
            onChange={e => handleRateChange(e.target.value as LearningRate)}
          >
            {filteredRateOptions.map(opt => (
              <option key={opt.value} value={opt.value}>
                {opt.label} — {opt.subtitle}
              </option>
            ))}
          </select>
        </div>

        {/* Desktop: rate card grid */}
        <div className="mb-10 hidden lg:block">
          <p className="mb-15 font-semibold text-text">Learning rate</p>
          <div className="grid grid-cols-2 gap-10">
            {filteredRateOptions.map(opt => (
              <SelectableCard
                key={opt.value}
                active={rate === opt.value}
                onClick={() => handleRateChange(opt.value)}
              >
                <span className="block font-semibold">{opt.label}</span>
                <span className="text-sm opacity-70">{opt.subtitle}</span>
              </SelectableCard>
            ))}
          </div>
        </div>

        {showAllSeenNotice && (
          <div className="mt-20 rounded-md border-2 border-brand bg-bg-l2 p-20">
            <p className="text-sm text-text">
              You've seen all {wordPool.length} words — no new words will appear
              this session.
            </p>
            {PRIZE_COPY_ENABLED && (
              <p className="mt-10 text-sm text-text opacity-70">
                You've gone through the whole library! That makes me very happy.
                Send me a screenshot — if you're the first, there's a little
                present in it for you.
              </p>
            )}
          </div>
        )}

        {!dashboardTipDismissed && coachMarksEnabled && (
          <div className="mt-20">
            <CoachMark
              text="Read a word card, then answer questions. The app decides what comes next."
              onDismiss={dismissDashboardTip}
            />
          </div>
        )}

        <button
          className={ctaButton}
          onClick={() => {
            dismissDashboardTip();
            onStart(duration, filter);
          }}
        >
          Start →
        </button>
      </Card>
    </div>
  );
};

export { SessionDashboard };
