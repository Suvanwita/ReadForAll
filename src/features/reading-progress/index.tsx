import { useEffect, useState } from 'react';
import type { FeatureReaderContext, ReadForAllFeature } from '../../types/features';

interface ReadingProgressConfig {
  enabled: boolean;
  [key: string]: unknown;
}

export function calculateReadingProgress(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
): number {
  const scrollable = scrollHeight - clientHeight;
  if (scrollable <= 0) return 100;
  return Math.round(Math.min(100, Math.max(0, (scrollTop / scrollable) * 100)));
}

function ReadingProgressToolbar({ scrollContainerRef }: FeatureReaderContext<ReadingProgressConfig>) {
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const update = () => {
      setPercent(calculateReadingProgress(container.scrollTop, container.scrollHeight, container.clientHeight));
    };
    update();
    container.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(container);
    const content = container.querySelector('.rfa-reader-container');
    if (content) observer?.observe(content);

    return () => {
      container.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer?.disconnect();
    };
  }, [scrollContainerRef]);

  return (
    <div style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8 }}>
      <div
        role="progressbar"
        aria-label="Reading progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        style={{ flex: 1, height: 5, borderRadius: 5, background: 'var(--rfa-reader-border, #dce3e6)', overflow: 'hidden', pointerEvents: 'none' }}
      >
        <div style={{ width: `${percent}%`, height: '100%', background: 'var(--rfa-reader-link, #1967a7)', transition: 'width 100ms ease', pointerEvents: 'none' }} />
      </div>
      <span aria-hidden="true" style={{ minWidth: 36, textAlign: 'right', color: 'var(--rfa-reader-fg, #1b2428)', fontSize: 12, fontWeight: 700 }}>
        {percent}%
      </span>
    </div>
  );
}

const readingProgress: ReadForAllFeature<ReadingProgressConfig> = {
  id: 'reading-progress',
  name: 'Reading Progress',
  description: 'Show how far you have read in Reader Mode.',
  defaultConfig: { enabled: true },
  ReaderToolbarSlot: ReadingProgressToolbar,
};

export default readingProgress;
