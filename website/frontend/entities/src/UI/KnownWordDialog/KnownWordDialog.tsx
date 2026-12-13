import React, { useState } from 'react';
import { Checkbox } from '@whitelotus/front-shared';

type Props = {
  onConfirm: (dontShowAgain: boolean) => void;
  onCancel: () => void;
};

const KnownWordDialog: React.FC<Props> = ({ onConfirm, onCancel }) => {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-20">
      <div className="absolute inset-0 bg-dark opacity-50" onClick={onCancel} />
      <div className="relative w-full max-w-4xl rounded-lg border-2 border-brand bg-bg-l2 p-30 shadow-lg">
        <h2 className="text-base mb-10 font-semibold text-text">
          Mark as known?
        </h2>
        <p className="mb-20 text-sm text-text opacity-70">
          This word will be removed from your future sessions. You can restore
          it any time from Settings.
        </p>
        <div className="mb-20 opacity-70">
          <Checkbox
            checked={dontShowAgain}
            onChange={e => setDontShowAgain(e.target.checked)}
            label="Don't show this again"
          />
        </div>
        <div className="flex justify-end gap-10">
          <button
            onClick={onCancel}
            className="rounded-md border-2 border-brand px-20 py-10 text-sm text-text transition-colors duration-200 hover:bg-brand-2"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(dontShowAgain)}
            className="rounded-md border-2 border-brand bg-brand px-20 py-10 text-sm text-text-cta transition-colors duration-200"
          >
            Already know it →
          </button>
        </div>
      </div>
    </div>
  );
};

export { KnownWordDialog };
