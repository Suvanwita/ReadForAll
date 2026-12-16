import { describe, expect, it } from 'vitest';
import highContrast, { normalizeConfig, presets } from '../src/features/high-contrast';
import { DEFAULT_SETTINGS } from '../src/settings/defaults';
import { normalizeSettings } from '../src/settings/settings';

describe('high contrast plugin', () => {
  it('normalizes unsupported presets and enabled state', () => {
    expect(normalizeConfig(undefined)).toEqual({ enabled: false, preset: 'black-on-white' });
    expect(normalizeConfig({ enabled: true, preset: 'unknown' as never })).toEqual({ enabled: true, preset: 'black-on-white' });
    expect(normalizeConfig({ enabled: true, preset: 'yellow-on-black' }).preset).toBe('yellow-on-black');
  });

  it('injects a single style, updates it, and cleans up without touching page content', () => {
    const config = normalizeConfig({ enabled: true, preset: 'white-on-black' });
    highContrast.applyOnPage?.(true, config, { settings: DEFAULT_SETTINGS, getArticle: () => null });
    const style = document.getElementById('readforall-high-contrast-style');
    expect(style?.textContent).toContain('#000000');
    expect(style?.textContent).not.toContain('img, video');

    highContrast.applyOnPage?.(true, { ...config, preset: 'soft-cream-tint' }, { settings: DEFAULT_SETTINGS, getArticle: () => null });
    expect(document.querySelectorAll('#readforall-high-contrast-style')).toHaveLength(1);
    expect(document.getElementById('readforall-high-contrast-style')?.textContent).toContain('#fff8e7');
    highContrast.applyOnPage?.(false, config, { settings: DEFAULT_SETTINGS, getArticle: () => null });
    expect(document.getElementById('readforall-high-contrast-style')).toBeNull();
  });

  it('keeps foreground and link colors at WCAG AAA contrast against the background', () => {
    const luminance = (hex: string) => {
      const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
      const [red, green, blue] = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    };
    const contrast = (a: string, b: string) => {
      const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (values[0] + 0.05) / (values[1] + 0.05);
    };
    for (const palette of Object.values(presets)) {
      expect(contrast(palette.foreground, palette.background)).toBeGreaterThanOrEqual(7);
      expect(contrast(palette.link, palette.background)).toBeGreaterThanOrEqual(7);
    }
  });

  it('registers an off-by-default config', () => {
    expect(normalizeSettings(DEFAULT_SETTINGS).features['high-contrast']).toEqual(highContrast.defaultConfig);
  });
});
