import React from 'react';
import { Sparkles } from 'lucide-react';
import { getFeatureConfig, getRegisteredFeatures } from '../../features/registry';
import type { FeatureConfig } from '../../types/features';
import type { ReadForAllSettings } from '../../types/settings';

interface FeaturePluginsSectionProps {
  settings: ReadForAllSettings;
  onUpdateFeature: (
    featureId: string,
    partial: Partial<FeatureConfig>,
  ) => void;
}

/**
 * Automatically renders popup cards for single-file plugins registered under `src/features/<name>/index.tsx`.
 */
export const FeaturePluginsSection: React.FC<FeaturePluginsSectionProps> = ({
  settings,
  onUpdateFeature,
}) => {
  const features = getRegisteredFeatures();
  if (features.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Additional reading features"
      className="rounded-2xl border border-[#DDE3E0] bg-white p-3.5 shadow-xs space-y-3"
    >
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4F5D66]">
        <Sparkles size={14} aria-hidden="true" className="text-[#176068]" />
        <span>Extra Reading Tools</span>
      </div>

      <div className="space-y-2.5">
        {features.map((feature) => {
          const config = getFeatureConfig(settings, feature);
          const CustomControls = feature.PopupControls;

          return (
            <div
              key={feature.id}
              className="rounded-xl border border-[#E6ECE9] bg-[#FAFBF9] p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#1B2428]">
                    {feature.name}
                  </p>
                  <p className="text-[11px] text-[#52616A] leading-snug">
                    {feature.description}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={config.enabled}
                  aria-label={`${config.enabled ? 'Disable' : 'Enable'} ${feature.name}`}
                  onClick={() =>
                    onUpdateFeature(feature.id, { enabled: !config.enabled })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176068] ${
                    config.enabled
                      ? 'border-[#176068] bg-[#176068]'
                      : 'border-[#CBD5D2] bg-[#DCE3E0]'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      config.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {CustomControls && (
                <CustomControls
                  config={config}
                  settings={settings}
                  onChange={(partial) => onUpdateFeature(feature.id, partial)}
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
