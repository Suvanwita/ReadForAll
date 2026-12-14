import type React from 'react';
import type { ExtractedArticle } from './reader';
import type { ReadForAllSettings } from './settings';

/**
 * Base configuration object stored per registered feature plugin.
 */
export interface FeatureConfig {
  enabled: boolean;
  [key: string]: unknown;
}

/**
 * Context passed to webpage-level feature lifecycle hooks in the content script.
 */
export interface FeaturePageContext {
  settings: ReadForAllSettings;
  /** Extracts the current page article via Readability without mutating the DOM. */
  getArticle: () => ExtractedArticle | null;
}

/**
 * Context passed to feature UI slots rendered inside Distraction-Free Reader Mode.
 */
export interface FeatureReaderContext<
  TConfig extends FeatureConfig = FeatureConfig,
> {
  config: TConfig;
  article: ExtractedArticle | null;
  settings: ReadForAllSettings;
  /** Ref to the scrollable Reader Mode container (.rfa-reader-backdrop). */
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Props passed to a feature's optional custom controls in the extension popup.
 */
export interface FeaturePopupProps<
  TConfig extends FeatureConfig = FeatureConfig,
> {
  config: TConfig;
  settings: ReadForAllSettings;
  onChange: (partial: Partial<TConfig>) => void;
}

/**
 * Contract for single-file pluggable features under `src/features/<name>/index.tsx`.
 */
export interface ReadForAllFeature<
  TConfig extends FeatureConfig = FeatureConfig,
> {
  /** Unique kebab-case identifier (e.g. 'paragraph-focus'). */
  id: string;
  /** Short human-readable name displayed in the popup. */
  name: string;
  /** Concise one-line description shown under the feature title. */
  description: string;
  /** Default persisted configuration for this feature. */
  defaultConfig: TConfig;
  /** Optional validator/normalizer for persisted feature values. */
  normalizeConfig?: (raw: Partial<TConfig> | undefined) => TConfig;

  /**
   * Optional webpage lifecycle hook invoked in the content script whenever
   * settings change or the master switch toggles.
   */
  applyOnPage?: (
    active: boolean,
    config: TConfig,
    context: FeaturePageContext,
  ) => void;
  /** Optional cleanup hook called when the feature or extension is disabled. */
  cleanupOnPage?: () => void;

  /** Optional extra controls rendered inside the feature's popup card. */
  PopupControls?: React.ComponentType<FeaturePopupProps<TConfig>>;

  /** Optional slot rendered at the bottom of Reader Mode's sticky toolbar. */
  ReaderToolbarSlot?: React.ComponentType<FeatureReaderContext<TConfig>>;

  /** Optional slot rendered above the article inside Reader Mode's card. */
  ReaderHeaderSlot?: React.ComponentType<FeatureReaderContext<TConfig>>;
}
