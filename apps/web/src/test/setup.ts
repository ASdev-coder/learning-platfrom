import '@testing-library/jest-dom/vitest';

import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, expect, vi } from 'vitest';

import { setSessionExpiredHandler } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { useUiStore } from '@/stores/ui-store';
import { resetDb } from '@/test/db';
import { forbiddenRequests } from '@/test/handlers';
import { requestLog, server } from '@/test/server';

// CI runners are slower than dev machines: pages with several queries can take over the
// default 1 s to settle, so `findBy*` / `waitFor` wait up to 5 s.
configure({ asyncUtilTimeout: 5000 });

// jsdom lacks these browser APIs used by Radix / Sonner / the theme sync.
if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}
if (!('ResizeObserver' in window)) {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Object.defineProperty(window, 'ResizeObserver', { writable: true, value: ResizeObserverStub });
}

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));

beforeEach(() => {
  resetDb();
  requestLog.length = 0;
  forbiddenRequests.length = 0;
  localStorage.clear();
  useAuthStore.getState().clearSession();
  useUiStore.setState({ theme: 'light', sidebarOpen: false });
  setSessionExpiredHandler(() => {});
});

afterEach(() => {
  cleanup();
  server.resetHandlers();
  // Overview 4.4: no page may call an endpoint that answers 403 for the current role.
  expect(forbiddenRequests, 'requests answered with 403').toEqual([]);
});

afterAll(() => server.close());
