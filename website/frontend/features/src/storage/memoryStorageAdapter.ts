import type {
  ExerciseEvent,
  WordsSeenStore,
  RecordStreakResult,
  ActiveLevel,
  LearningRate,
  SessionFilter,
} from '../Session/sessionStorage';
import type { StoragePort, StorageSnapshot } from './storagePort';

// A factory, not a constant: a shared object would hand every adapter the
// same exerciseLog/wordsSeen/knownWords references, so one adapter mutating
// them would change the defaults for every adapter created afterwards.
const defaultSnapshot = (): StorageSnapshot => ({
  exerciseLog: [],
  wordsSeen: {},
  streak: null,
  activeLevel: 'b1',
  learningRate: 'balanced',
  sessionFilter: null,
  knownWords: [],
  sessionTimeout: 5,
  autoAdvanceCorrectSeconds: 4,
  autoAdvanceWrongSeconds: 8,
  flipAnimation: false,
  hardcoreMode: false,
  mobileFullView: false,
  knownWordConfirmed: false,
});

export class MemoryStorageAdapter implements StoragePort {
  private snapshot: StorageSnapshot;

  constructor(initial: Partial<StorageSnapshot> = {}) {
    this.snapshot = { ...defaultSnapshot(), ...initial };
  }

  // Copies the mutable containers, not just the top level: components hold
  // this object as React state, and a consumer mutating a nested array would
  // otherwise change stored state invisibly and without a re-render.
  read(): StorageSnapshot {
    return {
      ...this.snapshot,
      exerciseLog: [...this.snapshot.exerciseLog],
      wordsSeen: { ...this.snapshot.wordsSeen },
      knownWords: [...this.snapshot.knownWords],
      streak: this.snapshot.streak ? { ...this.snapshot.streak } : null,
    };
  }

  // Mirrors sessionStorage.ts's writeActiveLevel: changing level also
  // clears sessionFilter, since its valid options are level-dependent.
  writeActiveLevel(level: ActiveLevel): void {
    this.snapshot = {
      ...this.snapshot,
      activeLevel: level,
      sessionFilter: null,
    };
  }
  writeLearningRate(rate: LearningRate): void {
    this.snapshot = { ...this.snapshot, learningRate: rate };
  }
  writeSessionFilter(filter: SessionFilter): void {
    this.snapshot = { ...this.snapshot, sessionFilter: filter };
  }
  writeSessionTimeout(minutes: number): void {
    this.snapshot = { ...this.snapshot, sessionTimeout: minutes };
  }
  writeAutoAdvanceCorrectSeconds(seconds: number): void {
    this.snapshot = { ...this.snapshot, autoAdvanceCorrectSeconds: seconds };
  }
  writeAutoAdvanceWrongSeconds(seconds: number): void {
    this.snapshot = { ...this.snapshot, autoAdvanceWrongSeconds: seconds };
  }
  writeFlipAnimation(enabled: boolean): void {
    this.snapshot = { ...this.snapshot, flipAnimation: enabled };
  }
  writeHardcoreMode(enabled: boolean): void {
    this.snapshot = { ...this.snapshot, hardcoreMode: enabled };
  }
  writeMobileFullView(enabled: boolean): void {
    this.snapshot = { ...this.snapshot, mobileFullView: enabled };
  }
  writeWordsSeen(store: WordsSeenStore): void {
    this.snapshot = { ...this.snapshot, wordsSeen: store };
  }
  writeKnownWordConfirmed(): void {
    this.snapshot = { ...this.snapshot, knownWordConfirmed: true };
  }

  addKnownWord(key: string): void {
    if (!this.snapshot.knownWords.includes(key)) {
      this.snapshot = {
        ...this.snapshot,
        knownWords: [...this.snapshot.knownWords, key],
      };
    }
  }

  removeKnownWord(key: string): void {
    this.snapshot = {
      ...this.snapshot,
      knownWords: this.snapshot.knownWords.filter(k => k !== key),
    };
  }

  appendExerciseEvent(event: ExerciseEvent): void {
    this.snapshot = {
      ...this.snapshot,
      exerciseLog: [...this.snapshot.exerciseLog, event],
    };
  }

  recordSessionForStreak(): RecordStreakResult {
    const today = new Date().toLocaleDateString('sv');
    const prev = this.snapshot.streak;
    if (prev?.lastSessionDate === today) return { data: prev, isNewDay: false };
    const yesterday = new Date(Date.now() - 86_400_000).toLocaleDateString(
      'sv',
    );
    const count = prev?.lastSessionDate === yesterday ? prev.count + 1 : 1;
    const bestCount = Math.max(prev?.bestCount ?? 0, count);
    const next = { count, bestCount, lastSessionDate: today };
    this.snapshot = { ...this.snapshot, streak: next };
    return { data: next, isNewDay: true };
  }
}

export const createMemoryAdapter = (
  initial: Partial<StorageSnapshot> = {},
): MemoryStorageAdapter => new MemoryStorageAdapter(initial);
