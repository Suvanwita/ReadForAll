import { useEffect, useState } from 'react';
import type { FeatureReaderContext, ReadForAllFeature } from '../../types/features';

export function calculateReadingProgress(
  scrollTop: number,
  scrollHeight: number,
  clientHeight: number,
): number {
  const range = scrollHeight - clientHeight;
  if (range <= 0) return 100;
  return Math.round(Math.min(1, Math.max(0, scrollTop / range)) * 100);
}

function ReadingProgress({ article, scrollContainerRef }: FeatureReaderContext) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || !article) return;

    const update = () => {
      setProgress(
        calculateReadingProgress(container.scrollTop, container.scrollHeight, container.clientHeight),
      );
    };

    update();
    container.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(container);
    // The fixed backdrop's own dimensions do not change when article text
    // reflows. Observe its children as well to catch typography and image changes.
    for (const child of container.children) {
      observer?.observe(child);
    }

    return () => {
      container.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer?.disconnect();
    };
  }, [article, scrollContainerRef]);

  if (!article) return null;

  return (
    <div
      role="progressbar"
      aria-label="Reading progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
      style={{
        display: 'flex',
        alignItems: 'center',
        flexBasis: '100%',
        minWidth: 0,
        gap: 8,
        pointerEvents: 'none',
        color: 'var(--rfa-reader-fg, #1b2428)',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          flex: 1,
          height: 6,
          borderRadius: 999,
          backgroundColor: 'var(--rfa-reader-border, #dce3e6)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${progress}%`,
            height: '100%',
            backgroundColor: 'var(--rfa-reader-link, #0f6270)',
          }}
        />
      </div>
      <span aria-hidden="true" style={{ fontSize: 12, fontWeight: 600, minWidth: 38, textAlign: 'right' }}>
        {progress}%
      </span>
    </div>
  );
}

const readingProgress: ReadForAllFeature = {
  id: 'reading-progress',
  name: 'Reading Progress',
  description: 'See how much of the article remains in Reader Mode.',
  defaultConfig: { enabled: true },
  ReaderToolbarSlot: ReadingProgress,
};

export default readingProgress;
