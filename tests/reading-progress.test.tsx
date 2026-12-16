import { createRef } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import readingProgress, { calculateReadingProgress } from '../src/features/reading-progress';
import { DEFAULT_SETTINGS } from '../src/settings/defaults';

it('clamps progress and handles short articles', () => {
  expect(calculateReadingProgress(0, 400, 400)).toBe(100);
  expect(calculateReadingProgress(50, 1000, 500)).toBe(10);
  expect(calculateReadingProgress(-10, 1000, 500)).toBe(0);
  expect(calculateReadingProgress(900, 1000, 500)).toBe(100);
});

describe('Reader Mode toolbar', () => {
  it('tracks its scroll container and responds to content resize', () => {
    let resize: (() => void) | undefined;
    const disconnect = vi.fn();
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { resize = callback; }
      observe = vi.fn();
      disconnect = disconnect;
    });
    const container = document.createElement('div');
    const content = document.createElement('main');
    content.className = 'rfa-reader-container';
    container.append(content);
    let scrollTop = 0;
    let scrollHeight = 1000;
    Object.defineProperties(container, {
      scrollTop: { get: () => scrollTop },
      scrollHeight: { get: () => scrollHeight },
      clientHeight: { get: () => 500 },
    });
    const ref = createRef<HTMLDivElement>();
    Object.defineProperty(ref, 'current', { value: container });
    const Slot = readingProgress.ReaderToolbarSlot!;
    const view = render(<Slot config={{ enabled: true }} article={null} settings={DEFAULT_SETTINGS} scrollContainerRef={ref} />);
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '0');

    scrollTop = 250;
    fireEvent.scroll(container);
    expect(bar).toHaveAttribute('aria-valuenow', '50');

    scrollHeight = 750;
    act(() => resize?.());
    expect(bar).toHaveAttribute('aria-valuenow', '100');
    view.unmount();
    expect(disconnect).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });
});
