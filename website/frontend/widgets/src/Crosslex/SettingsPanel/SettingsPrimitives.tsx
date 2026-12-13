import React from 'react';

export const SectionHeading: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => <h2 className="text-base mb-15 font-semibold text-text">{children}</h2>;

export const Divider = () => (
  <div className="my-20 border-t border-brand opacity-30" />
);
