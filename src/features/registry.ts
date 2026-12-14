import type { FeatureConfig, ReadForAllFeature } from '../types/features';
import type { ReadForAllSettings } from '../types/settings';

interface FeatureModuleShape {
  default?: ReadForAllFeature;
  feature?: ReadForAllFeature;
}

const discoveredModules = import.meta.glob<FeatureModuleShape>(
  './*/index.{ts,tsx}',
  { eager: true },
);

function isValidFeature(value: unknown): value is ReadForAllFeature {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ReadForAllFeature>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.name === 'string' &&
    typeof candidate.description === 'string' &&
    Boolean(candidate.defaultConfig) &&
    typeof candidate.defaultConfig?.enabled === 'boolean'
  );
}

/**
 * Returns all valid single-file feature plugins discovered under `src/features/<name>/index.{ts,tsx}`.
 */
export function getRegisteredFeatures(): ReadForAllFeature[] {
  const seen = new Set<string>();
  const features: ReadForAllFeature[] = [];

  for (const mod of Object.values(discoveredModules)) {
    const candidate = mod.default ?? mod.feature;
    if (isValidFeature(candidate) && !seen.has(candidate.id)) {
      seen.add(candidate.id);
      features.push(candidate);
    }
  }

  return features.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Resolves a feature's normalized config from `settings.features`, falling back to its defaults.
 */
export function getFeatureConfig<TConfig extends FeatureConfig>(
  settings: ReadForAllSettings,
  feature: ReadForAllFeature<TConfig>,
): TConfig {
  const raw = settings.features?.[feature.id] as Partial<TConfig> | undefined;
  if (feature.normalizeConfig) {
    return feature.normalizeConfig(raw);
  }
  return {
    ...feature.defaultConfig,
    ...(raw && typeof raw === 'object' ? raw : {}),
    enabled:
      typeof raw?.enabled === 'boolean'
        ? raw.enabled
        : feature.defaultConfig.enabled,
  };
}
