import { getRegisteredFeatures } from '../features/registry';
import type { FeatureConfig } from '../types/features';
import {
  DEFAULT_SETTINGS,
  FONT_OPTIONS,
  SETTINGS_BOUNDS,
  SETTINGS_STORAGE_KEY,
  THEME_PALETTES,
} from './defaults';
import type {
  FontFamilyId,
  ReadForAllSettings,
  ReadingThemeId,
} from '../types/settings';

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value);
}

/**
 * Validates and normalizes partial or untrusted settings data against defaults and bounds.
 */
export function normalizeSettings(
  raw: Partial<ReadForAllSettings> | null | undefined,
): ReadForAllSettings {
  const input = raw ?? {};
  const fontFamily: FontFamilyId =
    input.fontFamily && input.fontFamily in FONT_OPTIONS
      ? input.fontFamily
      : DEFAULT_SETTINGS.fontFamily;

  const theme: ReadingThemeId =
    input.theme && input.theme in THEME_PALETTES
      ? input.theme
      : DEFAULT_SETTINGS.theme;

  const rawRuler = input.ruler ?? ({} as Partial<ReadForAllSettings['ruler']>);
  const rawSpeech = input.speech ?? ({} as Partial<ReadForAllSettings['speech']>);
  const rawFeatures =
    input.features && typeof input.features === 'object'
      ? input.features
      : {};

  const normalizedFeatures: Record<string, FeatureConfig> = {};
  for (const [key, value] of Object.entries(rawFeatures)) {
    if (value && typeof value === 'object') {
      normalizedFeatures[key] = {
        ...value,
        enabled: typeof value.enabled === 'boolean' ? value.enabled : false,
      };
    }
  }
  for (const feature of getRegisteredFeatures()) {
    const existing = rawFeatures[feature.id];
    normalizedFeatures[feature.id] = feature.normalizeConfig
      ? feature.normalizeConfig(existing)
      : {
          ...feature.defaultConfig,
          ...(existing && typeof existing === 'object' ? existing : {}),
          enabled:
            typeof existing?.enabled === 'boolean'
              ? existing.enabled
              : feature.defaultConfig.enabled,
        };
  }

  return {
    enabled:
      typeof input.enabled === 'boolean'
        ? input.enabled
        : DEFAULT_SETTINGS.enabled,
    fontFamily,
    fontSizePx: roundTo(
      clamp(
        typeof input.fontSizePx === 'number'
          ? input.fontSizePx
          : DEFAULT_SETTINGS.fontSizePx,
        SETTINGS_BOUNDS.fontSizePx.min,
        SETTINGS_BOUNDS.fontSizePx.max,
      ),
      0,
    ),
    letterSpacingEm: roundTo(
      clamp(
        typeof input.letterSpacingEm === 'number'
          ? input.letterSpacingEm
          : DEFAULT_SETTINGS.letterSpacingEm,
        SETTINGS_BOUNDS.letterSpacingEm.min,
        SETTINGS_BOUNDS.letterSpacingEm.max,
      ),
      2,
    ),
    wordSpacingEm: roundTo(
      clamp(
        typeof input.wordSpacingEm === 'number'
          ? input.wordSpacingEm
          : DEFAULT_SETTINGS.wordSpacingEm,
        SETTINGS_BOUNDS.wordSpacingEm.min,
        SETTINGS_BOUNDS.wordSpacingEm.max,
      ),
      2,
    ),
    lineHeight: roundTo(
      clamp(
        typeof input.lineHeight === 'number'
          ? input.lineHeight
          : DEFAULT_SETTINGS.lineHeight,
        SETTINGS_BOUNDS.lineHeight.min,
        SETTINGS_BOUNDS.lineHeight.max,
      ),
      1,
    ),
    paragraphSpacingEm: roundTo(
      clamp(
        typeof input.paragraphSpacingEm === 'number'
          ? input.paragraphSpacingEm
          : DEFAULT_SETTINGS.paragraphSpacingEm,
        SETTINGS_BOUNDS.paragraphSpacingEm.min,
        SETTINGS_BOUNDS.paragraphSpacingEm.max,
      ),
      1,
    ),
    theme,
    ruler: {
      enabled:
        typeof rawRuler.enabled === 'boolean'
          ? rawRuler.enabled
          : DEFAULT_SETTINGS.ruler.enabled,
      heightPx: roundTo(
        clamp(
          typeof rawRuler.heightPx === 'number'
            ? rawRuler.heightPx
            : DEFAULT_SETTINGS.ruler.heightPx,
          SETTINGS_BOUNDS.rulerHeightPx.min,
          SETTINGS_BOUNDS.rulerHeightPx.max,
        ),
        0,
      ),
      opacity: roundTo(
        clamp(
          typeof rawRuler.opacity === 'number'
            ? rawRuler.opacity
            : DEFAULT_SETTINGS.ruler.opacity,
          SETTINGS_BOUNDS.rulerOpacity.min,
          SETTINGS_BOUNDS.rulerOpacity.max,
        ),
        2,
      ),
      backgroundColor: isValidHexColor(rawRuler.backgroundColor)
        ? rawRuler.backgroundColor
        : DEFAULT_SETTINGS.ruler.backgroundColor,
    },
    speech: {
      voiceURI:
        typeof rawSpeech.voiceURI === 'string'
          ? rawSpeech.voiceURI
          : DEFAULT_SETTINGS.speech.voiceURI,
      rate: roundTo(
        clamp(
          typeof rawSpeech.rate === 'number'
            ? rawSpeech.rate
            : DEFAULT_SETTINGS.speech.rate,
          SETTINGS_BOUNDS.speechRate.min,
          SETTINGS_BOUNDS.speechRate.max,
        ),
        1,
      ),
    },
    features: normalizedFeatures,
  };
}

function getStorageArea(): chrome.storage.StorageArea | null {
  if (typeof chrome !== 'undefined' && chrome.storage) {
    return chrome.storage.sync ?? chrome.storage.local ?? null;
  }
  return null;
}

/**
 * Loads settings from chrome.storage (with localStorage fallback for standalone dev preview).
 */
export async function loadSettings(): Promise<ReadForAllSettings> {
  const storage = getStorageArea();
  if (storage) {
    try {
      const result = await storage.get(SETTINGS_STORAGE_KEY);
      return normalizeSettings(
        result?.[SETTINGS_STORAGE_KEY] as Partial<ReadForAllSettings> | undefined,
      );
    } catch {
      // Fallback gracefully if sync storage is unavailable in current context.
      if (chrome.storage.local && storage !== chrome.storage.local) {
        try {
          const localResult = await chrome.storage.local.get(SETTINGS_STORAGE_KEY);
          return normalizeSettings(
            localResult?.[SETTINGS_STORAGE_KEY] as
              | Partial<ReadForAllSettings>
              | undefined,
          );
        } catch {
          return normalizeSettings(DEFAULT_SETTINGS);
        }
      }
      return normalizeSettings(DEFAULT_SETTINGS);
    }
  }

  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      return normalizeSettings(JSON.parse(raw) as Partial<ReadForAllSettings>);
    }
  } catch {
    // Ignore localStorage restrictions.
  }
  return normalizeSettings(DEFAULT_SETTINGS);
}

/**
 * Persists normalized settings to chrome.storage (or localStorage in standalone dev mode).
 */
export async function saveSettings(
  next: ReadForAllSettings,
): Promise<ReadForAllSettings> {
  const normalized = normalizeSettings(next);
  const storage = getStorageArea();

  if (storage) {
    try {
      await storage.set({ [SETTINGS_STORAGE_KEY]: normalized });
      return normalized;
    } catch {
      if (chrome.storage.local && storage !== chrome.storage.local) {
        await chrome.storage.local.set({ [SETTINGS_STORAGE_KEY]: normalized });
      }
      return normalized;
    }
  }

  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore localStorage errors.
  }
  return normalized;
}

/**
 * Resets all preferences back to sensible defaults and saves them.
 */
export async function resetSettings(): Promise<ReadForAllSettings> {
  return saveSettings(normalizeSettings(DEFAULT_SETTINGS));
}

/**
 * Subscribes to external settings changes (e.g., popup updates observed by content scripts).
 */
export function subscribeToSettingsChanges(
  callback: (settings: ReadForAllSettings) => void,
): () => void {
  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
    ): void => {
      const change = changes[SETTINGS_STORAGE_KEY];
      if (change && change.newValue !== undefined) {
        callback(
          normalizeSettings(change.newValue as Partial<ReadForAllSettings>),
        );
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }

  const storageListener = (event: StorageEvent): void => {
    if (event.key === SETTINGS_STORAGE_KEY && event.newValue) {
      try {
        callback(
          normalizeSettings(
            JSON.parse(event.newValue) as Partial<ReadForAllSettings>,
          ),
        );
      } catch {
        // Ignore malformed JSON.
      }
    }
  };
  window.addEventListener('storage', storageListener);
  return () => window.removeEventListener('storage', storageListener);
}
