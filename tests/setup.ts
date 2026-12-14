import '@testing-library/jest-dom/vitest';
import { beforeEach, vi } from 'vitest';

const memorySyncStore: Record<string, unknown> = {};

export function resetMockStorage(): void {
  for (const key of Object.keys(memorySyncStore)) {
    delete memorySyncStore[key];
  }
}

beforeEach(() => {
  resetMockStorage();
  window.localStorage.clear();

  const mockChrome = {
    storage: {
      sync: {
        get: vi.fn(async (key: string) => ({
          [key]: memorySyncStore[key],
        })),
        set: vi.fn(async (items: Record<string, unknown>) => {
          Object.assign(memorySyncStore, items);
        }),
      },
      local: {
        get: vi.fn(async (key: string) => ({
          [key]: memorySyncStore[key],
        })),
        set: vi.fn(async (items: Record<string, unknown>) => {
          Object.assign(memorySyncStore, items);
        }),
      },
      onChanged: {
        addListener: vi.fn(),
        removeListener: vi.fn(),
      },
    },
    runtime: {
      getURL: vi.fn((path: string) => `chrome-extension://test-id/${path}`),
      onMessage: {
        addListener: vi.fn(),
        removeListener: vi.fn(),
      },
    },
    tabs: {
      query: vi.fn(async () => [{ id: 1, url: 'https://example.com/article' }]),
      sendMessage: vi.fn(async () => ({ ok: true })),
    },
  };

  Object.defineProperty(globalThis, 'chrome', {
    value: mockChrome,
    writable: true,
    configurable: true,
  });
});
