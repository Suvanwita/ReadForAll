import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, SETTINGS_BOUNDS } from '../src/settings/defaults';
import { getRegisteredFeatures } from '../src/features/registry';
import {
  loadSettings,
  normalizeSettings,
  resetSettings,
  saveSettings,
} from '../src/settings/settings';

describe('Settings management', () => {
  it('normalizes invalid and out-of-bounds values safely', () => {
    const normalized = normalizeSettings({
      fontFamily: 'comic-sans' as never,
      fontSizePx: 99,
      letterSpacingEm: -5,
      wordSpacingEm: 10,
      lineHeight: 0.2,
      paragraphSpacingEm: 9,
      theme: 'neon' as never,
      ruler: {
        enabled: true,
        heightPx: 500,
        opacity: 2,
        backgroundColor: 'not-a-hex',
      },
      speech: {
        voiceURI: 'voice-1',
        rate: 8,
      },
    });

    expect(normalized.fontFamily).toBe(DEFAULT_SETTINGS.fontFamily);
    expect(normalized.fontSizePx).toBe(SETTINGS_BOUNDS.fontSizePx.max);
    expect(normalized.letterSpacingEm).toBe(SETTINGS_BOUNDS.letterSpacingEm.min);
    expect(normalized.wordSpacingEm).toBe(SETTINGS_BOUNDS.wordSpacingEm.max);
    expect(normalized.lineHeight).toBe(SETTINGS_BOUNDS.lineHeight.min);
    expect(normalized.paragraphSpacingEm).toBe(
      SETTINGS_BOUNDS.paragraphSpacingEm.max,
    );
    expect(normalized.theme).toBe(DEFAULT_SETTINGS.theme);
    expect(normalized.ruler.heightPx).toBe(SETTINGS_BOUNDS.rulerHeightPx.max);
    expect(normalized.ruler.opacity).toBe(SETTINGS_BOUNDS.rulerOpacity.max);
    expect(normalized.ruler.backgroundColor).toBe(
      DEFAULT_SETTINGS.ruler.backgroundColor,
    );
    expect(normalized.speech.rate).toBe(SETTINGS_BOUNDS.speechRate.max);
  });

  it('persists, restores, and resets settings via chrome.storage', async () => {
    await saveSettings({
      ...DEFAULT_SETTINGS,
      fontFamily: 'opendyslexic',
      fontSizePx: 22,
      theme: 'sepia',
    });

    const loaded = await loadSettings();
    expect(loaded.fontFamily).toBe('opendyslexic');
    expect(loaded.fontSizePx).toBe(22);
    expect(loaded.theme).toBe('sepia');

    const expectedDefaults = {
      ...DEFAULT_SETTINGS,
      features: Object.fromEntries(
        getRegisteredFeatures().map((feature) => [feature.id, feature.defaultConfig]),
      ),
    };
    const reset = await resetSettings();
    expect(reset).toEqual(expectedDefaults);
    const reloaded = await loadSettings();
    expect(reloaded).toEqual(expectedDefaults);
  });
});
