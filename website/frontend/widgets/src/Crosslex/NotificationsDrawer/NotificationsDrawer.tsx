import React from 'react';
import { Badge } from '@whitelotus/front-shared';
import { CHANGELOG, CURRENT_BUILD_ID } from '../AlphaAnnouncement/changelog';

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

const parseDateFromBuildId = (buildId: string): string => {
  const match = buildId.match(/alpha-(\d{4}-\d{2}-\d{2})/);
  if (!match) return buildId;
  const [year, month, day] = match[1].split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const NotificationsDrawer: React.FC<Props> = ({ isOpen, onClose }) => {
  const entries = Object.entries(CHANGELOG);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-dark opacity-50"
          onClick={onClose}
        />
      )}
      <div
        className={`fixed top-0 right-0 z-40 flex h-full w-full flex-col border-l-2 border-brand bg-bg-l1 shadow-lg transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        style={{ maxWidth: '380px' }}
      >
        <div className="flex h-50 shrink-0 items-center justify-between border-b-2 border-brand bg-bg-l2 px-20">
          <span className="font-semibold text-text">Release notes</span>
          <button
            onClick={onClose}
            className="text-sm leading-none text-text transition-colors duration-200 hover:text-brand"
            aria-label="Close notifications"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-30 overflow-y-auto px-20 py-20">
          {entries.map(([buildId, entry]) => {
            const { body, changes } = entry.returningUser;
            const isLatest = buildId === CURRENT_BUILD_ID;

            return (
              <div key={buildId}>
                <div className="mb-8 flex items-center gap-10">
                  <span className="text-sm text-text opacity-50">
                    {parseDateFromBuildId(buildId)}
                  </span>
                  {isLatest && <Badge variant="dark">Latest</Badge>}
                </div>
                <p className="mb-10 font-semibold text-text">{body}</p>
                {changes.length > 0 && (
                  <ul className="space-y-5">
                    {changes.map((change, i) => (
                      <li
                        key={i}
                        className="gap-8 flex text-sm text-text opacity-70"
                      >
                        <span className="shrink-0 text-brand">–</span>
                        <span>{change}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};

export { NotificationsDrawer };
