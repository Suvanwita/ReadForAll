import { describe, expect, it } from 'vitest';
import { getFeatureConfig, getRegisteredFeatures } from '../src/features/registry';
import { DEFAULT_SETTINGS } from '../src/settings/defaults';
import { normalizeSettings } from '../src/settings/settings';
import type { ReadForAllFeature } from '../src/types/features';

describe('Feature plugin registry', () => {
  it('returns discovered features cleanly without throwing when none are added', () => {
    const features = getRegisteredFeatures();
    expect(Array.isArray(features)).toBe(true);
  });

  it('resolves default and normalized config for a feature plugin', () => {
    const sampleFeature: ReadForAllFeature<{ enabled: boolean; opacity: number }> = {
      id: 'sample-focus',
      name: 'Sample Focus',
      description: 'Focus helper',
      defaultConfig: { enabled: false, opacity: 0.5 },
      normalizeConfig: (raw) => ({
        enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : false,
        opacity:
          typeof raw?.opacity === 'number'
            ? Math.min(1, Math.max(0.1, raw.opacity))
            : 0.5,
      }),
    };

    const fromDefaults = getFeatureConfig(DEFAULT_SETTINGS, sampleFeature);
    expect(fromDefaults).toEqual({ enabled: false, opacity: 0.5 });

    const withOverrides = normalizeSettings({
      features: {
        'sample-focus': { enabled: true, opacity: 4 },
      },
    });
    const resolved = getFeatureConfig(withOverrides, sampleFeature);
    expect(resolved).toEqual({ enabled: true, opacity: 1 });
  });
});
