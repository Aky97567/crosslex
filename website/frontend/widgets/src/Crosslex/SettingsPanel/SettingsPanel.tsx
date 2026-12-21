import React from 'react';
import { Divider } from './SettingsPrimitives';
import { LevelSection } from './LevelSection';
import { SessionTimeoutSection } from './SessionTimeoutSection';
import { AutoAdvanceSection } from './AutoAdvanceSection';
import { MobileDisplaySection } from './MobileDisplaySection';
import { HardcoreModeSection } from './HardcoreModeSection';
import { StorageSection } from './StorageSection';
import { KnownWordsSection } from './KnownWordsSection';

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

const SettingsPanel: React.FC<Props> = ({ isOpen, onClose }) => (
  <>
    {isOpen && (
      <div
        className="fixed inset-0 z-30 bg-dark opacity-50"
        onClick={onClose}
      />
    )}
    <div
      className={`fixed top-0 right-0 z-40 flex size-full max-w-4xl flex-col border-l-2 border-brand bg-bg-l1 shadow-lg transition-transform duration-300 ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
      style={{ maxWidth: '380px' }}
    >
      <div className="shrink-0 border-b-2 border-brand bg-bg-l2">
        <div className="flex h-60 items-center justify-between px-20">
          <span className="font-semibold text-text">Settings</span>
          <button
            onClick={onClose}
            className="text-md leading-none text-text transition-colors duration-200 hover:text-brand"
            aria-label="Close settings"
          >
            ✕
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain p-20">
        <LevelSection />
        <Divider />
        <SessionTimeoutSection />
        <Divider />
        <AutoAdvanceSection />
        <Divider />
        <div className="md:hidden">
          <MobileDisplaySection />
          <Divider />
        </div>
        <HardcoreModeSection />
        <Divider />
        <StorageSection />
        <Divider />
        <KnownWordsSection />
        <Divider />
        {/* The privacy notice lived at /privacy.html with nothing linking to
            it, so the only way to reach it was to type the URL. That matters
            now that visits are counted: a disclosure nobody can find does not
            disclose anything. Plain anchor rather than a router link because
            the page is a static file outside the SPA — see the service
            worker's navigateFallbackDenylist in vite.config.ts. */}
        <div className="flex gap-20 text-sm opacity-70">
          <a href="/privacy.html" className="text-brand underline">
            Privacy notice
          </a>
          <a href="/impressum.html" className="text-brand underline">
            Impressum
          </a>
        </div>
      </div>
    </div>
  </>
);

export { SettingsPanel };
