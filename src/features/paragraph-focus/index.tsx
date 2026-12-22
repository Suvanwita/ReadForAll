import React from 'react';
import type {
  FeatureConfig,
  ReadForAllFeature,
} from '../../types/features';
import { isEditableElement } from '../../utils/dom';

interface ParagraphFocusConfig extends FeatureConfig {
  enabled: boolean;
  dimOpacity: number;
}

const DEFAULT_DIM_OPACITY = 0.25;
const MIN_DIM_OPACITY = 0.1;
const MAX_DIM_OPACITY = 0.8;

const PARAGRAPH_SELECTOR = 'p, li, blockquote';

const EXCLUDED_SELECTOR = [
  'nav',
  'header',
  'footer',
  'button',
  '[role="button"]',
  '[role="dialog"]',
  '[aria-modal="true"]',
  '[aria-hidden="true"]',
  '[data-modal]',
  '.modal',
  '.dialog',
  '#readforall-ruler-host',
  '#readforall-reader-host',
].join(',');

interface OriginalStyles {
  opacity: string;
  transition: string;
}

const originalStyles = new Map<HTMLElement, OriginalStyles>();

let currentParagraph: HTMLElement | null = null;
let isActive = false;

function getParagraphs(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(PARAGRAPH_SELECTOR),
  ).filter((element) => {
    if (element.closest(EXCLUDED_SELECTOR)) return false;
    if (!element.textContent?.trim()) return false;
    return true;
  });
}

function saveOriginalStyles(paragraph: HTMLElement): void {
  if (originalStyles.has(paragraph)) return;

  originalStyles.set(paragraph, {
    opacity: paragraph.style.opacity,
    transition: paragraph.style.transition,
  });
}

function highlightParagraph(
  paragraph: HTMLElement | null,
  dimOpacity: number,
): void {
  const paragraphs = getParagraphs();

  for (const element of paragraphs) {
    saveOriginalStyles(element);

    element.style.transition = 'opacity 150ms ease';
    element.style.opacity =
      element === paragraph ? '1' : String(dimOpacity);
  }

  currentParagraph = paragraph;
}

function findParagraph(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;

  const paragraph = target.closest<HTMLElement>(PARAGRAPH_SELECTOR);

  if (!paragraph || paragraph.closest(EXCLUDED_SELECTOR)) {
    return null;
  }

  if (!paragraph.textContent?.trim()) return null;

  return paragraph;
}

function cleanup(): void {
  window.removeEventListener('pointerover', handlePointerOver);
  window.removeEventListener('focusin', handleFocusIn);
  window.removeEventListener('keydown', handleKeyDown);

  for (const [element, styles] of originalStyles) {
    element.style.opacity = styles.opacity;
    element.style.transition = styles.transition;
  }

  originalStyles.clear();
  currentParagraph = null;
  isActive = false;
}

let activeDimOpacity = DEFAULT_DIM_OPACITY;

function handlePointerOver(event: PointerEvent): void {
  if (!isActive) return;

  const paragraph = findParagraph(event.target);

  if (paragraph) {
    highlightParagraph(paragraph, activeDimOpacity);
  }
}

function handleFocusIn(event: FocusEvent): void {
  if (!isActive) return;

  const paragraph = findParagraph(event.target);

  if (paragraph) {
    highlightParagraph(paragraph, activeDimOpacity);
  }
}

function handleKeyDown(event: KeyboardEvent): void {
  if (!isActive || !event.altKey || isEditableElement(event.target)) {
    return;
  }

  const key = event.key.toLowerCase();

  const movingDown = key === 'j' || key === 'arrowdown';
  const movingUp = key === 'k' || key === 'arrowup';

  if (!movingDown && !movingUp) return;

  const paragraphs = getParagraphs();

  if (paragraphs.length === 0) return;

  const currentIndex = currentParagraph
    ? paragraphs.indexOf(currentParagraph)
    : -1;

  let nextIndex: number;

  if (currentIndex === -1) {
    nextIndex = movingDown ? 0 : paragraphs.length - 1;
  } else {
    const direction = movingDown ? 1 : -1;
    nextIndex = Math.max(
      0,
      Math.min(paragraphs.length - 1, currentIndex + direction),
    );
  }

  event.preventDefault();

  const nextParagraph = paragraphs[nextIndex];

  highlightParagraph(nextParagraph, activeDimOpacity);

  if (typeof nextParagraph.scrollIntoView === 'function') {
    nextParagraph.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }
}

const ParagraphFocus: ReadForAllFeature<ParagraphFocusConfig> = {
  id: 'paragraph-focus',
  name: 'Paragraph Focus',
  description: 'Highlight one paragraph and dim surrounding text.',

  defaultConfig: {
    enabled: false,
    dimOpacity: DEFAULT_DIM_OPACITY,
  },

  normalizeConfig(raw) {
    const opacity =
      typeof raw?.dimOpacity === 'number' &&
      Number.isFinite(raw.dimOpacity)
        ? raw.dimOpacity
        : DEFAULT_DIM_OPACITY;

    return {
      enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : false,
      dimOpacity: Math.min(
        MAX_DIM_OPACITY,
        Math.max(MIN_DIM_OPACITY, opacity),
      ),
    };
  },

  applyOnPage(active, config) {
    cleanup();

    if (!active) return;

    activeDimOpacity = config.dimOpacity;
    isActive = true;

    window.addEventListener('pointerover', handlePointerOver);
    window.addEventListener('focusin', handleFocusIn);
    window.addEventListener('keydown', handleKeyDown);

    highlightParagraph(null, activeDimOpacity);
  },

  cleanupOnPage() {
    cleanup();
  },

  PopupControls({ config, onChange }) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="paragraph-focus-opacity">
            Dimmed paragraph opacity
          </label>
          <span>{Math.round(config.dimOpacity * 100)}%</span>
        </div>

        <input
          id="paragraph-focus-opacity"
          type="range"
          min={MIN_DIM_OPACITY}
          max={MAX_DIM_OPACITY}
          step={0.05}
          value={config.dimOpacity}
          onChange={(event) =>
            onChange({
              dimOpacity: Number(event.target.value),
            })
          }
          className="w-full cursor-pointer accent-[#176068]"
        />
      </div>
    );
  },
};

export default ParagraphFocus;