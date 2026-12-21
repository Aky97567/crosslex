import { beforeEach, describe, expect, it } from 'vitest';

import { LocalStorageAdapter } from './localStorageAdapter';
import { readLearningRate, readKnownWords } from '../Session/sessionStorage';
import type { ExerciseEvent } from '../Session/sessionStorage';

beforeEach(() => localStorage.clear());

const adapter = () => new LocalStorageAdapter();

const event = (wordKey: string): ExerciseEvent => ({
  ts: 1,
  sessionId: 1,
  wordKey,
  type: 'intro',
});

describe('read', () => {
  it('assembles a full snapshot from the defaults of empty storage', () => {
    // The adapter's job is to turn 14 independent read* calls into one
    // object; a missing or misspelled key would surface as undefined here
    // rather than as a visible failure anywhere else.
    const snapshot = adapter().read();

    expect(snapshot).toEqual({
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
  });

  it('reflects what is actually in localStorage', () => {
    const a = adapter();
    a.writeLearningRate('intensive');
    a.writeSessionTimeout(20);
    a.writeHardcoreMode(true);

    expect(a.read()).toMatchObject({
      learningRate: 'intensive',
      sessionTimeout: 20,
      hardcoreMode: true,
    });
  });

  it('reads back what a separate instance wrote', () => {
    // Nothing is cached on the instance — localStorage is the single source
    // of truth, which is what lets the provider be re-created freely.
    adapter().writeLearningRate('easy');

    expect(adapter().read().learningRate).toBe('easy');
  });
});

describe('writes delegate to the real storage functions', () => {
  it('persists a learning rate where sessionStorage can read it', () => {
    // The class assigns the module functions directly as fields, so this
    // confirms the wiring rather than re-testing sessionStorage, which has
    // its own suite.
    adapter().writeLearningRate('review');

    expect(readLearningRate()).toBe('review');
  });

  it('clears the session filter when the level changes', () => {
    const a = adapter();
    a.writeSessionFilter('health');

    a.writeActiveLevel('a2');

    expect(a.read()).toMatchObject({ activeLevel: 'a2', sessionFilter: null });
  });

  it('appends to the exercise log rather than replacing it', () => {
    const a = adapter();

    a.appendExerciseEvent(event('wohnung'));
    a.appendExerciseEvent(event('zug'));

    expect(a.read().exerciseLog.map(e => e.wordKey)).toEqual([
      'wohnung',
      'zug',
    ]);
  });

  it('adds and removes known words through the real store', () => {
    const a = adapter();

    a.addKnownWord('wohnung');
    expect(readKnownWords()).toEqual(['wohnung']);

    a.removeKnownWord('wohnung');
    expect(readKnownWords()).toEqual([]);
  });

  it('records a streak and returns the result', () => {
    const { data, isNewDay } = adapter().recordSessionForStreak();

    expect(isNewDay).toBe(true);
    expect(data.count).toBe(1);
    expect(adapter().read().streak?.count).toBe(1);
  });
});

describe('level scoping', () => {
  it('reads a different exercise log per level', () => {
    // words_seen, exercise_log and known_words are level-namespaced in
    // sessionStorage; the adapter must inherit that rather than flattening
    // everything into one store.
    const a = adapter();
    a.writeActiveLevel('b1');
    a.appendExerciseEvent(event('wohnung'));

    a.writeActiveLevel('a2');
    expect(a.read().exerciseLog).toEqual([]);

    a.writeActiveLevel('b1');
    expect(a.read().exerciseLog).toHaveLength(1);
  });
});
