import { cleanup, configure } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
});

// findBy* and waitFor give up after 1 s by default. The suite runs jsdom in
// parallel workers, and on a busy machine an async render can take longer,
// which made tests fail at random. A longer wait only delays a real failure;
// it never turns one into a pass.
configure({ asyncUtilTimeout: 4000 });

// jsdom does not implement matchMedia in every version — provide a minimal
// stub so components that read the motion preference keep working.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}

if (typeof window !== 'undefined' && typeof window.IntersectionObserver !== 'function') {
  class IntersectionObserverStub {
    root = null;
    rootMargin = '';
    thresholds = [];

    disconnect() {}
    observe() {}
    takeRecords() {
      return [];
    }
    unobserve() {}
  }

  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    value: IntersectionObserverStub,
  });
}
