import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StrictMode, isValidElement } from 'react';
import type { ReactElement } from 'react';

// Hoisted so the mock factory below can close over them.
const { renderSpy, createRootSpy } = vi.hoisted(() => ({
  renderSpy: vi.fn(),
  createRootSpy: vi.fn(),
}));

vi.mock('react-dom/client', () => ({
  default: {
    createRoot: (container: Element) => {
      createRootSpy(container);
      return { render: renderSpy };
    },
  },
}));

// lottie-web touches a 2D canvas context on import, which jsdom cannot give
// it; App pulls it in through the front-widgets barrel.
vi.mock('lottie-react', () => ({ default: () => null }));

beforeEach(() => {
  vi.resetModules();
  renderSpy.mockClear();
  createRootSpy.mockClear();
  document.body.innerHTML = '<div id="root"></div>';
});

describe('the entry point', () => {
  it('mounts into the #root element the HTML provides', async () => {
    // index.html ships exactly one mount node; a changed id here would leave
    // the app silently blank in production.
    await import('./main');

    expect(createRootSpy).toHaveBeenCalledTimes(1);
    expect(createRootSpy.mock.calls[0][0]).toBe(
      document.getElementById('root'),
    );
  });

  it('renders the app exactly once', async () => {
    await import('./main');

    expect(renderSpy).toHaveBeenCalledTimes(1);
    expect(isValidElement(renderSpy.mock.calls[0][0])).toBe(true);
  });

  it('wraps the app in StrictMode and the client context', async () => {
    // StrictMode double-invokes effects in development, which is what surfaces
    // the storage side effects App runs on mount. ClientContextProvider is
    // what front-shared reads for its client flags.
    //
    // Compared by element type rather than by name: a context provider's type
    // is an object, so it has no readable name to assert on. The comparison
    // targets are imported here rather than at the top of the file — the
    // resetModules in beforeEach gives main.tsx a fresh module graph, so a
    // top-level import would hold a different instance of the same component
    // and every identity check would fail.
    await import('./main');
    const { ClientContextProvider } = await import('@whitelotus/front-shared');
    const { default: App } = await import('./App');

    const tree = renderSpy.mock.calls[0][0] as ReactElement<{
      children: ReactElement<{ value: unknown; children: ReactElement }>;
    }>;

    expect(tree.type).toBe(StrictMode);

    const provider = tree.props.children;
    expect(provider.type).toBe(ClientContextProvider);
    expect(provider.props.value).toEqual({});
    expect(provider.props.children.type).toBe(App);
  });
});
