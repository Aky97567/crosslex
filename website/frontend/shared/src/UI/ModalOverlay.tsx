import React, { ReactNode } from 'react';

type Props = {
  children: ReactNode;
};

const ModalOverlay: React.FC<Props> = ({ children }) => (
  <div className="fixed inset-0 z-40 flex items-center justify-center bg-dark">
    <div className="mx-20 w-full max-w-400">{children}</div>
  </div>
);

export { ModalOverlay };
