import React from 'react';

type BodyTextProps = {
  children: React.ReactNode;
  className?: string;
  as?: 'p' | 'span';
};

const BodyText: React.FC<BodyTextProps> = ({
  children,
  className = '',
  as: Tag = 'p',
}) => (
  <Tag
    className={`text-base mb-10 text-text sm:text-md md:text-lg lg:text-lg ${className}`}
  >
    {children}
  </Tag>
);

export { BodyText };
