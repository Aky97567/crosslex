import React from 'react';

type CtaTextProps = {
  children: React.ReactNode;
  className?: string;
};

const CtaText: React.FC<CtaTextProps> = ({ children, className = '' }) => {
  return (
    <p
      className={`text-base text-text-cta sm:text-md md:text-md lg:text-md ${className}`}
    >
      {children}
    </p>
  );
};

export { CtaText };
