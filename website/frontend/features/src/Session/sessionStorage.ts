import type { WordTheme } from '@whitelotus/common-crosslex-view';
export type { WordTheme } from '@whitelotus/common-crosslex-view';

export type LearningRate = 'review' | 'easy' | 'balanced' | 'intensive';

// A session is narrowed by at most one filter at a time — a WordTheme, a
// part-of-speech filter ('verbs_only' / 'adjectives_only'), or none.
// Deliberately not independently-combinable fields: a theme and a
// part-of-speech filter can intersect to a tiny or empty word pool with no
// warning, so mutual exclusivity is enforced by using a single value, not by
// validation.
export type PartOfSpeechFilter = 'verbs_only' | 'adjectives_only';
export type SessionFilter = WordTheme | PartOfSpeechFilter | null;

const SESSION_FILTER_KEY = 'crosslex:session_filter';
const VALID_THEMES: WordTheme[] = [
  'transport',
  'health',
  'daily_life',
  'work',
  'bureaucracy',
  'finance',
  'trennbar',
  'timetable',
  'reflexiv',
  'irregular',
  'irregular_comparison',
];
const VALID_PART_OF_SPEECH_FILTERS: PartOfSpeechFilter[] = [
  'verbs_only',
  'adjectives_only',
];

export const readSessionFilter = (): SessionFilter => {
  try {
    const raw = localStorage.getItem(SESSION_FILTER_KEY);
    if (VALID_PART_OF_SPEECH_FILTERS.includes(raw as PartOfSpeechFilter)) {
      return raw as PartOfSpeechFilter;
    }
    return VALID_THEMES.includes(raw as WordTheme) ? (raw as WordTheme) : null;
  } catch {
    return null;
  }
};

export const writeSessionFilter = (filter: SessionFilter): void => {
  try {
    if (filter === null) {
      localStorage.removeItem(SESSION_FILTER_KEY);
    } else {
      localStorage.setItem(SESSION_FILTER_KEY, filter);
    }
  } catch {}
};

export type RateConfig = {
  newWordProbability: number;
};

export const RATE_CONFIG: Record<LearningRate, RateConfig> = {
  review: { newWordProbability: 0 },
  easy: { newWordProbability: 0.1 },
  balanced: { newWordProbability: 0.25 },
  intensive: { newWordProbability: 0.5 },
};

// ─── Level ───────────────────────────────────────────────────────────────────

export type ActiveLevel = 'a1' | 'a2' | 'b1' | 'b2';

const LEVEL_KEY = 'crosslex:level';
const LEVEL_SELECTED_KEY = 'crosslex:level_selected';
const VALID_LEVELS: ActiveLevel[] = ['a1', 'a2', 'b1', 'b2'];

export const readActiveLevel = (): ActiveLevel => {
  try {
    const raw = localStorage.getItem(LEVEL_KEY);
    return VALID_LEVELS.includes(raw as ActiveLevel)
      ? (raw as ActiveLevel)
      : 'b1';
  } catch {
    return 'b1';
  }
};

export const writeActiveLevel = (level: ActiveLevel): void => {
  try {
    localStorage.setItem(LEVEL_KEY, level);
  } catch {}
  // crosslex:session_filter is global, not leveled like words_seen/
  // exercise_log/known_words — its valid *options* (which themes exist,
  // whether the level has verbs/adjectives at all) are level-dependent, so a
  // filter left over from the previous level can silently narrow the new
  // level's pool to zero with no error (see docs/session-loop.md, "What
  // resets on a CEFR level change"). Clearing it here, in the one shared
  // write path, covers every call site rather than relying on each one to
  // remember.
  writeSessionFilter(null);
};

export const readLevelSelected = (): boolean => {
  try {
    return localStorage.getItem(LEVEL_SELECTED_KEY) === 'true';
  } catch {
    return false;
  }
};

export const writeLevelSelected = (): void => {
  try {
    localStorage.setItem(LEVEL_SELECTED_KEY, 'true');
  } catch {}
};

// ─── Storage migration ────────────────────────────────────────────────────────

export const migrateStorage = (): void => {
  const migrations: [string, string][] = [
    ['crosslex:words_seen', 'crosslex:words_seen:b1'],
    ['crosslex:exercise_log', 'crosslex:exercise_log:b1'],
    ['crosslex:known_words', 'crosslex:known_words:b1'],
  ];

  let hadLegacyData = false;
  try {
    for (const [legacy, namespaced] of migrations) {
      const legacyData = localStorage.getItem(legacy);
      if (legacyData && !localStorage.getItem(namespaced)) {
        localStorage.setItem(namespaced, legacyData);
        hadLegacyData = true;
      }
    }
    // Set default level; skip wizard for users who already had B1 data
    if (!localStorage.getItem(LEVEL_KEY)) {
      localStorage.setItem(LEVEL_KEY, 'b1');
      if (hadLegacyData) {
        localStorage.setItem(LEVEL_SELECTED_KEY, 'true');
      }
    }
  } catch {}
};

// ─── Level-namespaced key helper ──────────────────────────────────────────────

const leveledKey = (base: string): string => `${base}:${readActiveLevel()}`;

// ─── Words seen ───────────────────────────────────────────────────────────────

export type WordStats = {
  count: number;
  accuracy: number;
  lastSeen: number;
};

export type WordsSeenStore = Record<string, WordStats>;

export const readWordsSeen = (): WordsSeenStore => {
  try {
    const raw = localStorage.getItem(leveledKey('crosslex:words_seen'));
    return raw ? (JSON.parse(raw) as WordsSeenStore) : {};
  } catch {
    return {};
  }
};

export const writeWordsSeen = (store: WordsSeenStore): void => {
  try {
    localStorage.setItem(
      leveledKey('crosslex:words_seen'),
      JSON.stringify(store),
    );
  } catch {}
};

export const updateWordStats = (
  store: WordsSeenStore,
  wordKey: string,
  correct: boolean,
): WordsSeenStore => {
  const prev = store[wordKey] ?? { count: 0, accuracy: 0, lastSeen: 0 };
  const newCount = prev.count + 1;
  const newAccuracy =
    (prev.accuracy * prev.count + (correct ? 1 : 0)) / newCount;
  return {
    ...store,
    [wordKey]: { count: newCount, accuracy: newAccuracy, lastSeen: Date.now() },
  };
};

export const seedWordStats = (
  store: WordsSeenStore,
  wordKey: string,
): WordsSeenStore => {
  if (store[wordKey]) return store;
  return {
    ...store,
    [wordKey]: { count: 0, accuracy: 0, lastSeen: Date.now() },
  };
};

// ─── Learning rate ────────────────────────────────────────────────────────────

export const readLearningRate = (): LearningRate => {
  try {
    const raw = localStorage.getItem('crosslex:learning_rate');
    if (raw === 'review') return 'review';
    if (raw === 'easy') return 'easy';
    if (raw === 'intensive') return 'intensive';
    return 'balanced';
  } catch {
    return 'balanced';
  }
};

export const writeLearningRate = (rate: LearningRate): void => {
  try {
    localStorage.setItem('crosslex:learning_rate', rate);
  } catch {}
};

// ─── Exercise log ─────────────────────────────────────────────────────────────

export type ExerciseEvent = {
  ts: number;
  sessionId: number;
  wordKey: string;
  type: 'intro' | 'exercise';
  exerciseType?:
    'meaningGuess' | 'contextBlank' | 'wordDefinition' | 'typeTheWord';
  correct?: boolean;
};

export const appendExerciseEvent = (event: ExerciseEvent): void => {
  try {
    const key = leveledKey('crosslex:exercise_log');
    const raw = localStorage.getItem(key);
    const log: ExerciseEvent[] = raw
      ? (JSON.parse(raw) as ExerciseEvent[])
      : [];
    log.push(event);
    localStorage.setItem(key, JSON.stringify(log));
  } catch {}
};

export const readExerciseLog = (): ExerciseEvent[] => {
  try {
    const raw = localStorage.getItem(leveledKey('crosslex:exercise_log'));
    return raw ? (JSON.parse(raw) as ExerciseEvent[]) : [];
  } catch {
    return [];
  }
};

// ─── Word readiness ───────────────────────────────────────────────────────────

export type WordReadiness = 'wired' | 'familiar' | 'seedPlanted';

export type MetricsSummary = {
  seedPlanted: number;
  familiar: number;
  wired: number;
};

export const computeWordMetrics = (
  log: ExerciseEvent[],
): Record<string, WordReadiness> => {
  const introduced = new Set<string>();
  const exercisesByWord: Record<string, ExerciseEvent[]> = {};

  for (const event of log) {
    if (event.type === 'intro') {
      introduced.add(event.wordKey);
    } else {
      (exercisesByWord[event.wordKey] ??= []).push(event);
    }
  }

  const result: Record<string, WordReadiness> = {};
  for (const wordKey of Array.from(introduced)) {
    const exercises = exercisesByWord[wordKey] ?? [];
    const correctCount = exercises.filter(e => e.correct).length;
    const lastTwo = exercises.slice(-2);
    const lastTwoCorrect =
      lastTwo.length === 2 && lastTwo.every(e => e.correct);

    if (correctCount >= 4 && lastTwoCorrect) {
      result[wordKey] = 'wired';
    } else if (correctCount >= 2) {
      result[wordKey] = 'familiar';
    } else {
      result[wordKey] = 'seedPlanted';
    }
  }
  return result;
};

export const getMetricsSummary = (log: ExerciseEvent[]): MetricsSummary => {
  const metrics = computeWordMetrics(log);
  const summary: MetricsSummary = { seedPlanted: 0, familiar: 0, wired: 0 };
  for (const level of Object.values(metrics)) {
    summary[level] += 1;
  }
  return summary;
};

// ─── Session timeout ──────────────────────────────────────────────────────────

export const readSessionTimeout = (): number => {
  try {
    const raw = localStorage.getItem('crosslex:session_timeout');
    const parsed = raw ? parseInt(raw, 10) : NaN;
    return isNaN(parsed) || parsed < 1 ? 5 : parsed;
  } catch {
    return 5;
  }
};

export const writeSessionTimeout = (minutes: number): void => {
  try {
    localStorage.setItem('crosslex:session_timeout', String(minutes));
  } catch {}
};

// ─── Auto-advance ──────────────────────────────────────────────────────────────

// 0 = auto-advance off entirely; 1 = smallest permissible value when on.
export const AUTO_ADVANCE_MAX_SECONDS = 20;

const clampAutoAdvanceSeconds = (seconds: number): number =>
  Math.min(Math.max(seconds, 0), AUTO_ADVANCE_MAX_SECONDS);

export const readAutoAdvanceCorrectSeconds = (): number => {
  try {
    const raw = localStorage.getItem('crosslex:auto_advance_correct_seconds');
    const parsed = raw ? parseInt(raw, 10) : NaN;
    return isNaN(parsed) ? 4 : clampAutoAdvanceSeconds(parsed);
  } catch {
    return 4;
  }
};

export const writeAutoAdvanceCorrectSeconds = (seconds: number): void => {
  try {
    localStorage.setItem(
      'crosslex:auto_advance_correct_seconds',
      String(clampAutoAdvanceSeconds(seconds)),
    );
  } catch {}
};

// Wrong answers default to a longer window than correct ones — there's more
// to read (the revealed correction) before moving on.
export const readAutoAdvanceWrongSeconds = (): number => {
  try {
    const raw = localStorage.getItem('crosslex:auto_advance_wrong_seconds');
    const parsed = raw ? parseInt(raw, 10) : NaN;
    return isNaN(parsed) ? 8 : clampAutoAdvanceSeconds(parsed);
  } catch {
    return 8;
  }
};

export const writeAutoAdvanceWrongSeconds = (seconds: number): void => {
  try {
    localStorage.setItem(
      'crosslex:auto_advance_wrong_seconds',
      String(clampAutoAdvanceSeconds(seconds)),
    );
  } catch {}
};

// ─── Heal words seen ──────────────────────────────────────────────────────────

export const healWordsSeen = (activePool: string[]): WordsSeenStore => {
  const pool = new Set(activePool);
  const store = readWordsSeen();
  const healed: WordsSeenStore = {};
  let changed = false;
  for (const [key, stats] of Object.entries(store)) {
    if (pool.has(key)) {
      healed[key] = stats;
    } else {
      changed = true;
    }
  }
  if (changed) writeWordsSeen(healed);
  return changed ? healed : store;
};

// ─── Known words ──────────────────────────────────────────────────────────────

export const readKnownWords = (): string[] => {
  try {
    const raw = localStorage.getItem(leveledKey('crosslex:known_words'));
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
};

export const addKnownWord = (wordKey: string): void => {
  try {
    const current = readKnownWords();
    if (!current.includes(wordKey)) {
      localStorage.setItem(
        leveledKey('crosslex:known_words'),
        JSON.stringify([...current, wordKey]),
      );
    }
  } catch {}
};

export const removeKnownWord = (wordKey: string): void => {
  try {
    const current = readKnownWords();
    localStorage.setItem(
      leveledKey('crosslex:known_words'),
      JSON.stringify(current.filter(k => k !== wordKey)),
    );
  } catch {}
};

// ─── Flip animation ───────────────────────────────────────────────────────────

export const readFlipAnimation = (): boolean => {
  try {
    return localStorage.getItem('crosslex:flip_animation') === 'true';
  } catch {
    return false;
  }
};

export const writeFlipAnimation = (enabled: boolean): void => {
  try {
    localStorage.setItem('crosslex:flip_animation', String(enabled));
  } catch {}
};

export const readMobileFullView = (): boolean => {
  try {
    return localStorage.getItem('crosslex:mobile_full_view') === 'true';
  } catch {
    return false;
  }
};

export const writeMobileFullView = (enabled: boolean): void => {
  try {
    localStorage.setItem('crosslex:mobile_full_view', String(enabled));
  } catch {}
};

// ─── Known word confirmed ─────────────────────────────────────────────────────

export const readKnownWordConfirmed = (): boolean => {
  try {
    return localStorage.getItem('crosslex:known_word_confirmed') === 'true';
  } catch {
    return false;
  }
};

export const writeKnownWordConfirmed = (): void => {
  try {
    localStorage.setItem('crosslex:known_word_confirmed', 'true');
  } catch {}
};

// ─── Hardcore mode ───────────────────────────────────────────────────────────

export const readHardcoreMode = (): boolean => {
  try {
    return localStorage.getItem('crosslex:hardcore_mode') === 'true';
  } catch {
    return false;
  }
};

export const writeHardcoreMode = (enabled: boolean): void => {
  try {
    localStorage.setItem('crosslex:hardcore_mode', String(enabled));
  } catch {}
};

// ─── Streak ──────────────────────────────────────────────────────────────────

export type StreakData = {
  count: number;
  bestCount: number;
  lastSessionDate: string; // YYYY-MM-DD local date
};

const STREAK_KEY = 'crosslex:streak';

const todayDate = (): string => new Date().toLocaleDateString('sv');
const yesterdayDate = (): string =>
  new Date(Date.now() - 86_400_000).toLocaleDateString('sv');

export const readStreak = (): StreakData | null => {
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StreakData;
    return { ...parsed, bestCount: parsed.bestCount ?? 0 }; // bestCount may be missing in old data
  } catch {
    return null;
  }
};

export type RecordStreakResult = { data: StreakData; isNewDay: boolean };

export const recordSessionForStreak = (): RecordStreakResult => {
  const today = todayDate();
  const prev = readStreak();
  if (prev?.lastSessionDate === today) {
    return { data: prev, isNewDay: false }; // already practiced today, no change
  }
  let count: number;
  if (!prev) {
    count = 1;
  } else if (prev.lastSessionDate === yesterdayDate()) {
    count = prev.count + 1;
  } else {
    count = 1; // streak broken, reset
  }
  const bestCount = Math.max(prev?.bestCount ?? 0, count);
  const next: StreakData = { count, bestCount, lastSessionDate: today };
  try {
    localStorage.setItem(STREAK_KEY, JSON.stringify(next));
  } catch {}
  return { data: next, isNewDay: true };
};

export const hasSessionToday = (): boolean =>
  readStreak()?.lastSessionDate === todayDate();

// ─── Storage usage ────────────────────────────────────────────────────────────

export const readStorageUsage = (): { key: string; bytes: number }[] => {
  const level = readActiveLevel();
  const keys = [
    `crosslex:words_seen:${level}`,
    `crosslex:exercise_log:${level}`,
    `crosslex:known_words:${level}`,
    'crosslex:learning_rate',
    'crosslex:session_timeout',
    'crosslex:known_word_confirmed',
    'crosslex:seen_build',
    LEVEL_KEY,
  ];
  // Guarded like every other read in this file. This one is reached from the
  // settings panel, which the app keeps mounted at all times, so a browser
  // that refuses a read would otherwise take the whole app down rather than
  // just this panel. An unreadable key reports zero bytes.
  return keys.map(key => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key);
    } catch {}
    return { key, bytes: new Blob([raw ?? '']).size };
  });
};
