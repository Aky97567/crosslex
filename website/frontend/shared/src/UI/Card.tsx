import { FC, ReactNode } from 'react';
import { Heading as HeadingElement } from '@whitelotus/common-crosslex-view';
import { Heading } from './Text';

interface CardProps {
  children: ReactNode;
  className?: string;
  heading?: HeadingElement;
  needClose?: boolean;
  onClose?: () => void;
  showContent?: boolean;
}

const Card: FC<CardProps> = ({
  children,
  className = '',
  heading,
  needClose = false,
  onClose,
  showContent = true,
}) => {
  return (
    <div
      className={`rounded-lg border-2 border-solid border-brand bg-bg-l2 p-30 shadow-lg md:max-w-none`}
    >
      {needClose ? (
        <div className="mb-4 flex items-center justify-between">
          <Heading heading={heading} />
          {needClose && (
            <button
              onClick={onClose}
              aria-label="Close"
              className="text-text hover:text-brand focus:outline-hidden"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="size-60"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>
      ) : (
        <Heading heading={heading} />
      )}
      {
        <div
          className={`${className} transition-opacity duration-300 ${showContent ? 'opacity-100' : 'opacity-0'}`}
        >
          {children}
        </div>
      }
    </div>
  );
};

export { Card };
