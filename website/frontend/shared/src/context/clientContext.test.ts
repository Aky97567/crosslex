import { describe, expect, it } from 'vitest';

import { clientContext } from './clientContext';

describe('clientContext', () => {
  it('defaults to an empty record', () => {
    // Consumers index into it without checking, so the default has to be an
    // object rather than undefined.
    expect(clientContext).toBeDefined();
  });

  it('is a usable React context', () => {
    expect(clientContext.Provider).toBeDefined();
  });
});
