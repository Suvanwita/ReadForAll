import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import feature, { calculateReadingProgress } from '../src/features/reading-progress';
import { getRegisteredFeatures } from '../src/features/registry';
import { DEFAULT_SETTINGS } from '../src/settings/defaults';
import type { ExtractedArticle } from '../src/types/reader';

const article: ExtractedArticle = {
  title: 'Example',
  byline: null,
  siteName: null,
  publishedTime: null,
  excerpt: null,
  sanitizedHtml: '<p>Example article</p>',
  textContent: 'Example article',
  estimatedMinutes: 1,
  sourceUrl: 'https://example.com/article',
};

describe('Reading progress plugin', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    [0, 1000, 500, 0],
    [250, 1000, 500, 50],
    [500, 1000, 500, 100],
    [-10, 1000, 500, 0],
    [900, 1000, 500, 100],
    [0, 500, 500, 100],
    [0, 300, 500, 100],
  ])('calculates progress for %d / %d / %d as %d%%', (top, height, viewport, expected) => {
    expect(calculateReadingProgress(top, height, viewport)).toBe(expected);
  });

  it('is discovered and enabled by default', () => {
    expect(getRegisteredFeatures()).toContain(feature);
    expect(feature.defaultConfig.enabled).toBe(true);
  });

  it('tracks reader scroll and content resize, then cleans up when removed', () => {
    const container = document.createElement('div');
    const toolbar = document.createElement('div');
    const main = document.createElement('main');
    container.append(toolbar, main);
    let height = 1000;
    let viewport = 500;
    Object.defineProperties(container, {
      scrollHeight: { get: () => height },
      clientHeight: { get: () => viewport },
    });
    const add = vi.spyOn(container, 'addEventListener');
    const remove = vi.spyOn(container, 'removeEventListener');
    const observe = vi.fn();
    const disconnect = vi.fn();
    let notifyResize = () => {};
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) { notifyResize = callback; }
        observe = observe;
        disconnect = disconnect;
      },
    );

    const Slot = feature.ReaderToolbarSlot!;
    const { unmount } = render(
      <Slot
        article={article}
        config={feature.defaultConfig}
        settings={DEFAULT_SETTINGS}
        scrollContainerRef={{ current: container }}
      />,
    );
    const bar = screen.getByRole('progressbar', { name: 'Reading progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '0');
    expect(add).toHaveBeenCalledWith('scroll', expect.any(Function), { passive: true });
    expect(observe).toHaveBeenCalledWith(container);
    expect(observe).toHaveBeenCalledWith(main);
    expect(observe).toHaveBeenCalledWith(toolbar);

    container.scrollTop = 250;
    fireEvent.scroll(container);
    expect(bar).toHaveAttribute('aria-valuenow', '50');
    expect(bar).toHaveTextContent('50%');

    height = 1500;
    act(() => notifyResize());
    expect(bar).toHaveAttribute('aria-valuenow', '25');

    viewport = 1500;
    act(() => notifyResize());
    expect(bar).toHaveAttribute('aria-valuenow', '100');

    unmount();
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
    expect(disconnect).toHaveBeenCalledOnce();
  });
});
