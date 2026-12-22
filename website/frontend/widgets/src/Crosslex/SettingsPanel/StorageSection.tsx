import React from 'react';
import { readStorageUsage } from '@whitelotus/front-features';
import { SectionHeading } from './SettingsPrimitives';

const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
};

const SHORT_KEY: Record<string, string> = {
  'crosslex:words_seen': 'Words seen',
  'crosslex:exercise_log': 'Exercise log',
  'crosslex:known_words': 'Known words',
  'crosslex:learning_rate': 'Learning rate',
  'crosslex:session_timeout': 'Session timeout',
  'crosslex:known_word_confirmed': 'Known-word prompt',
  'crosslex:seen_build': 'Seen build',
  'crosslex:level': 'Active level',
};

// readStorageUsage reports the leveled keys with their ':{level}' suffix
// (crosslex:words_seen:b1), so a direct lookup misses every one of them and
// the panel falls back to showing the raw storage key. Strip the suffix
// before looking the label up.
const labelFor = (key: string): string =>
  SHORT_KEY[key] ?? SHORT_KEY[key.replace(/:(a1|a2|b1|b2)$/, '')] ?? key;

export const StorageSection: React.FC = () => {
  const usage = readStorageUsage();
  const total = usage.reduce((sum, { bytes }) => sum + bytes, 0);

  return (
    <div>
      <SectionHeading>Storage usage</SectionHeading>
      <ul className="space-y-8">
        {usage.map(({ key, bytes }) => (
          <li key={key} className="flex justify-between text-sm">
            <span className="text-text opacity-70">{labelFor(key)}</span>
            <span className="text-text tabular-nums">{formatBytes(bytes)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-10 flex justify-between border-t border-brand pt-10 text-sm font-semibold opacity-70">
        <span className="text-text">Total</span>
        <span className="text-text tabular-nums">{formatBytes(total)}</span>
      </div>
      <p className="mt-10 text-sm text-text opacity-60">
        Everything listed here is stored locally in your browser and never sent
        to a server.
      </p>
    </div>
  );
};
