import React, { useState } from 'react';
import {
  readSessionTimeout,
  writeSessionTimeout,
} from '@whitelotus/front-features';
import { SectionHeading } from './SettingsPrimitives';

export const SessionTimeoutSection: React.FC = () => {
  const [timeout, setTimeout] = useState(() => readSessionTimeout());

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    const clamped = isNaN(val) || val < 1 ? 1 : val;
    setTimeout(clamped);
    writeSessionTimeout(clamped);
  };

  return (
    <div>
      <SectionHeading>Session timeout</SectionHeading>
      <div className="flex items-center gap-15">
        <input
          type="number"
          min={1}
          value={timeout}
          onChange={handleChange}
          className="w-80 rounded-md border-2 border-brand bg-bg-l2 px-15 py-10 text-center text-text"
        />
        <span className="text-sm text-text opacity-70">
          minutes of inactivity
        </span>
      </div>
      <p className="mt-10 text-sm text-text opacity-60">
        Active sessions end automatically after this period of no interaction.
      </p>
    </div>
  );
};
