import type {
  FontFamilyId,
  FontOptionMeta,
  ReadForAllSettings,
  ReadingThemeId,
  ThemePalette,
} from '../types/settings';

export const SETTINGS_STORAGE_KEY = 'readforall_settings_v1';

/**
 * Hard numeric boundaries shared by UI sliders and settings sanitization.
 */
export const SETTINGS_BOUNDS = {
  fontSizePx: { min: 14, max: 32, step: 1 },
  letterSpacingEm: { min: 0, max: 0.2, step: 0.01 },
  wordSpacingEm: { min: 0, max: 0.4, step: 0.02 },
  lineHeight: { min: 1.2, max: 2.4, step: 0.1 },
  paragraphSpacingEm: { min: 0.5, max: 2.5, step: 0.1 },
  rulerHeightPx: { min: 24, max: 120, step: 4 },
  rulerOpacity: { min: 0.1, max: 0.7, step: 0.05 },
  speechRate: { min: 0.6, max: 2.0, step: 0.1 },
} as const;

export const FONT_OPTIONS: Record<FontFamilyId, FontOptionMeta> = {
  'atkinson-hyperlegible': {
    id: 'atkinson-hyperlegible',
    label: 'Atkinson Hyperlegible',
    description: 'High-legibility typeface designed by Braille Institute',
    cssFontFamily: '"Atkinson Hyperlegible", Verdana, Arial, sans-serif',
  },
  opendyslexic: {
    id: 'opendyslexic',
    label: 'OpenDyslexic',
    description: 'Weighted bottoms to help anchor letter orientation',
    cssFontFamily: '"OpenDyslexic", Verdana, Arial, sans-serif',
  },
  arial: {
    id: 'arial',
    label: 'Arial',
    description: 'Clean, familiar sans-serif available everywhere',
    cssFontFamily: 'Arial, Helvetica, sans-serif',
  },
  verdana: {
    id: 'verdana',
    label: 'Verdana',
    description: 'Wide-proportioned sans-serif built for screen clarity',
    cssFontFamily: 'Verdana, Geneva, sans-serif',
  },
};

export const FONT_OPTION_LIST: FontOptionMeta[] = [
  FONT_OPTIONS['atkinson-hyperlegible'],
  FONT_OPTIONS.opendyslexic,
  FONT_OPTIONS.arial,
  FONT_OPTIONS.verdana,
];

export const THEME_PALETTES: Record<ReadingThemeId, ThemePalette> = {
  light: {
    id: 'light',
    label: 'Light',
    description: 'Crisp high-contrast paper feel',
    background: '#FAFBF9',
    surface: '#FFFFFF',
    text: '#1B2428',
    mutedText: '#4F5D66',
    border: '#DCE3E6',
    link: '#0F6270',
  },
  sepia: {
    id: 'sepia',
    label: 'Warm Sepia',
    description: 'Soft cream tones that reduce eye glare',
    background: '#F5EFE1',
    surface: '#FBF7EE',
    text: '#2D2418',
    mutedText: '#665744',
    border: '#E1D5BE',
    link: '#7C4B16',
  },
  dark: {
    id: 'dark',
    label: 'Dark',
    description: 'Low-luminance charcoal for dim environments',
    background: '#171B1E',
    surface: '#20262B',
    text: '#E9EEF2',
    mutedText: '#A8B5C0',
    border: '#333C44',
    link: '#7DD3FC',
  },
};

export const THEME_LIST: ThemePalette[] = [
  THEME_PALETTES.light,
  THEME_PALETTES.sepia,
  THEME_PALETTES.dark,
];

export const RULER_COLOR_PRESETS = [
  { label: 'Warm Amber', hex: '#FDE68A' },
  { label: 'Soft Sky', hex: '#BAE6FD' },
  { label: 'Mint Sage', hex: '#A7F3D0' },
  { label: 'Gentle Lavender', hex: '#DDD6FE' },
  { label: 'Soft Rose', hex: '#FECDD3' },
] as const;

export const DEFAULT_SETTINGS: ReadForAllSettings = {
  enabled: true,
  fontFamily: 'atkinson-hyperlegible',
  fontSizePx: 18,
  letterSpacingEm: 0.03,
  wordSpacingEm: 0.08,
  lineHeight: 1.6,
  paragraphSpacingEm: 1.1,
  theme: 'light',
  ruler: {
    enabled: false,
    heightPx: 44,
    opacity: 0.35,
    backgroundColor: '#FDE68A',
  },
  speech: {
    voiceURI: '',
    rate: 1.0,
  },
  features: {},
};
