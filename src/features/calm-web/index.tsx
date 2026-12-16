import type React from 'react';
import type {
  FeatureConfig,
  FeaturePopupProps,
  ReadForAllFeature,
} from '../../types/features';

export interface CalmWebConfig extends FeatureConfig {
  enabled: boolean;
  pauseAutoplayVideos: boolean;
  freezeGifs: boolean;
  [key: string]: unknown;
}

interface FrozenGifRecord {
  img: HTMLImageElement;
  originalSrc: string;
  originalSrcset: string | null;
}

const STYLE_ID = 'readforall-calm-web-style';
const ROOT_ATTR = 'data-readforall-calm-web';

let frozenGifs: FrozenGifRecord[] = [];
let pausedVideos = new Set<HTMLVideoElement>();
let handledVideos = new WeakSet<HTMLVideoElement>();
let attemptedGifs = new WeakSet<HTMLImageElement>();
let gifLoadListeners = new Map<HTMLImageElement, () => void>();
let observer: MutationObserver | null = null;
let currentConfig: CalmWebConfig | null = null;

/**
 * Builds scoped CSS that stops animations, transitions, and smooth scrolling
 * while leaving ReadForAll's own UI hosts untouched.
 */
export function buildCalmWebCss(): string {
  return `
html[${ROOT_ATTR}="true"],
html[${ROOT_ATTR}="true"] *:not([id^="readforall-"]):not([id^="readforall-"] *) {
  animation: none !important;
  transition: none !important;
  scroll-behavior: auto !important;
}

html[${ROOT_ATTR}="true"] *:not([id^="readforall-"]):not([id^="readforall-"] *)::before,
html[${ROOT_ATTR}="true"] *:not([id^="readforall-"]):not([id^="readforall-"] *)::after {
  animation: none !important;
  transition: none !important;
}
`.trim();
}

function ensureStyleElement(): void {
  let styleEl = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STYLE_ID;
    (document.head ?? document.documentElement).appendChild(styleEl);
  }
  const css = buildCalmWebCss();
  if (styleEl.textContent !== css) {
    styleEl.textContent = css;
  }
}

function pauseAutoplayVideos(): void {
  const videos = document.querySelectorAll<HTMLVideoElement>('video[autoplay]');
  for (const video of videos) {
    if (handledVideos.has(video)) continue;
    handledVideos.add(video);

    const wasPlaying = !video.paused;
    try {
      video.pause();
      if (wasPlaying) {
        pausedVideos.add(video);
      }
    } catch {
      handledVideos.delete(video);
    }
  }
}

function restorePausedVideos(): void {
  for (const video of pausedVideos) {
    if (!video.paused) continue;
    try {
      const result = video.play();
      if (result && typeof result.catch === 'function') {
        result.catch(() => undefined);
      }
    } catch {
      // Ignore videos that cannot resume (for example, removed from the DOM).
    }
  }
  pausedVideos.clear();
}

function isGifImage(img: HTMLImageElement): boolean {
  const src = img.getAttribute('src') ?? '';
  if (!src) return false;
  if (/^data:image\/gif/i.test(src)) return true;

  try {
    const url = new URL(src, document.baseURI);
    return url.pathname.toLowerCase().endsWith('.gif');
  } catch {
    return /\.gif(?:[?#]|$)/i.test(src);
  }
}

function tryFreezeGif(img: HTMLImageElement): void {
  if (!isGifImage(img)) return;
  if (attemptedGifs.has(img)) return;
  if (frozenGifs.some((record) => record.img === img)) return;

  const width = img.naturalWidth;
  const height = img.naturalHeight;

  if (!img.complete || width <= 0 || height <= 0) {
    if (!gifLoadListeners.has(img)) {
      const handleLoad = (): void => {
        gifLoadListeners.delete(img);
        img.removeEventListener('load', handleLoad);
        if (currentConfig?.freezeGifs) {
          tryFreezeGif(img);
        }
      };
      gifLoadListeners.set(img, handleLoad);
      img.addEventListener('load', handleLoad, { once: true });
    }
    return;
  }

  attemptedGifs.add(img);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  let context: CanvasRenderingContext2D | null = null;
  try {
    context = canvas.getContext('2d');
  } catch {
    return;
  }
  if (!context) return;

  try {
    context.drawImage(img, 0, 0, width, height);
    const snapshot = canvas.toDataURL('image/png');
    if (!snapshot.startsWith('data:image/')) return;

    const originalSrc = img.getAttribute('src');
    if (!originalSrc) return;
    const originalSrcset = img.getAttribute('srcset');

    frozenGifs.push({ img, originalSrc, originalSrcset });
    if (originalSrcset !== null) {
      img.removeAttribute('srcset');
    }
    img.setAttribute('src', snapshot);
  } catch {
    // Cross-origin GIFs taint the canvas and throw SecurityError; keep them intact.
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

function freezeGifImages(): void {
  const images = document.querySelectorAll<HTMLImageElement>('img[src]');
  for (const img of images) {
    tryFreezeGif(img);
  }
}

function restoreFrozenGifs(): void {
  for (const record of frozenGifs) {
    record.img.setAttribute('src', record.originalSrc);
    if (record.originalSrcset !== null) {
      record.img.setAttribute('srcset', record.originalSrcset);
    }
  }
  frozenGifs = [];
}

function removeGifLoadListeners(): void {
  for (const [img, listener] of gifLoadListeners) {
    img.removeEventListener('load', listener);
  }
  gifLoadListeners.clear();
}

function startObserver(): void {
  if (observer || typeof MutationObserver === 'undefined') return;
  const target = document.documentElement ?? document.body;
  if (!target) return;

  observer = new MutationObserver(() => {
    if (!currentConfig) return;
    if (currentConfig.pauseAutoplayVideos) {
      pauseAutoplayVideos();
    }
    if (currentConfig.freezeGifs) {
      freezeGifImages();
    }
  });
  observer.observe(target, { childList: true, subtree: true });
}

function cleanupCalmWeb(): void {
  document.getElementById(STYLE_ID)?.remove();
  document.documentElement?.removeAttribute(ROOT_ATTR);

  observer?.disconnect();
  observer = null;

  removeGifLoadListeners();
  restoreFrozenGifs();
  restorePausedVideos();

  handledVideos = new WeakSet<HTMLVideoElement>();
  attemptedGifs = new WeakSet<HTMLImageElement>();
  currentConfig = null;
}

const CalmWebPopupControls: React.FC<FeaturePopupProps<CalmWebConfig>> = ({
  config,
  onChange,
}) => {
  const options: Array<{
    key: 'pauseAutoplayVideos' | 'freezeGifs';
    label: string;
    description: string;
  }> = [
    {
      key: 'pauseAutoplayVideos',
      label: 'Pause autoplay videos',
      description: 'Stop videos that start playing on their own.',
    },
    {
      key: 'freezeGifs',
      label: 'Freeze animated GIFs',
      description: 'Show a still first frame when the image allows it.',
    },
  ];

  return (
    <div className="space-y-2 border-t border-[#E6ECE9] pt-2.5">
      {options.map((option) => {
        const checked = config[option.key];
        return (
          <div
            key={option.key}
            className="flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#1B2428]">
                {option.label}
              </p>
              <p className="text-[10px] leading-snug text-[#52616A]">
                {option.description}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={checked}
              aria-label={`${checked ? 'Disable' : 'Enable'} ${option.label}`}
              onClick={() =>
                onChange({
                  [option.key]: !checked,
                } as Partial<CalmWebConfig>)
              }
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176068] ${
                checked
                  ? 'border-[#176068] bg-[#176068]'
                  : 'border-[#CBD5D2] bg-[#DCE3E0]'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                  checked ? 'translate-x-[18px]' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        );
      })}
    </div>
  );
};

const calmWebFeature: ReadForAllFeature<CalmWebConfig> = {
  id: 'calm-web',
  name: 'Calm Web Mode',
  description: 'Pause animations, autoplaying videos, and animated GIFs.',
  defaultConfig: {
    enabled: false,
    pauseAutoplayVideos: true,
    freezeGifs: true,
  },
  normalizeConfig(raw) {
    return {
      enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : false,
      pauseAutoplayVideos:
        typeof raw?.pauseAutoplayVideos === 'boolean'
          ? raw.pauseAutoplayVideos
          : true,
      freezeGifs:
        typeof raw?.freezeGifs === 'boolean' ? raw.freezeGifs : true,
    };
  },

  applyOnPage(active, config) {
    if (!active) {
      cleanupCalmWeb();
      return;
    }

    currentConfig = { ...config };
    ensureStyleElement();
    document.documentElement?.setAttribute(ROOT_ATTR, 'true');

    if (config.pauseAutoplayVideos) {
      pauseAutoplayVideos();
    } else {
      restorePausedVideos();
      handledVideos = new WeakSet<HTMLVideoElement>();
    }

    if (config.freezeGifs) {
      freezeGifImages();
    } else {
      restoreFrozenGifs();
      removeGifLoadListeners();
      attemptedGifs = new WeakSet<HTMLImageElement>();
    }

    startObserver();
  },

  cleanupOnPage() {
    cleanupCalmWeb();
  },

  PopupControls: CalmWebPopupControls,
};

export default calmWebFeature;
