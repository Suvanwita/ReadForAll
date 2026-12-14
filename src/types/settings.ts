import type { FeatureConfig } from './features';

/**
 * Supported accessible font families bundled or universally available.
 */
export type FontFamilyId =
  | 'arial'
  | 'verdana'
  | 'atkinson-hyperlegible'
  | 'opendyslexic';

/**
 * Reading appearance themes tailored for visual comfort and low-glare contrast.
 */
export type ReadingThemeId = 'light' | 'sepia' | 'dark';

/**
 * Configuration for the interactive pointer/keyboard reading ruler.
 */
export interface ReadingRulerSettings {
  enabled: boolean;
  /** Strip height in pixels (24 - 120). */
  heightPx: number;
  /** Strip opacity (0.10 - 0.70). */
  opacity: number;
  /** Hex color value for the reading strip highlight. */
  backgroundColor: string;
}

/**
 * Configuration for browser-native Web Speech API playback.
 */
export interface SpeechSettings {
  /** Preferred SpeechSynthesisVoice.voiceURI, or empty string for browser default. */
  voiceURI: string;
  /** Playback rate multiplier (0.6 - 2.0). */
  rate: number;
}

/**
 * Complete persistent user configuration for ReadForAll.
 */
export interface ReadForAllSettings {
  /** Master switch enabling/disabling page modifications. */
  enabled: boolean;
  /** Selected accessible typeface. */
  fontFamily: FontFamilyId;
  /** Base readable font size in pixels (14 - 32). */
  fontSizePx: number;
  /** Extra letter spacing in em (0 - 0.20). */
  letterSpacingEm: number;
  /** Extra word spacing in em (0 - 0.40). */
  wordSpacingEm: number;
  /** Line height unitless multiplier (1.2 - 2.4). */
  lineHeight: number;
  /** Paragraph bottom margin in em (0.5 - 2.5). */
  paragraphSpacingEm: number;
  /** Active reading appearance theme. */
  theme: ReadingThemeId;
  /** Interactive reading ruler preferences. */
  ruler: ReadingRulerSettings;
  /** Text-to-speech preferences. */
  speech: SpeechSettings;
  /** Per-feature plugin settings keyed by feature id. */
  features: Record<string, FeatureConfig>;
}

/**
 * Descriptor for each selectable font family in the UI and typography engine.
 */
export interface FontOptionMeta {
  id: FontFamilyId;
  label: string;
  description: string;
  cssFontFamily: string;
}

/**
 * Color palette definition for a reading appearance theme.
 */
export interface ThemePalette {
  id: ReadingThemeId;
  label: string;
  description: string;
  background: string;
  surface: string;
  text: string;
  mutedText: string;
  border: string;
  link: string;
}
