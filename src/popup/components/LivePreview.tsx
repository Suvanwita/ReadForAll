import React from 'react';
import { Eye } from 'lucide-react';
import { FONT_OPTIONS, THEME_PALETTES } from '../../settings/defaults';
import type { ReadForAllSettings } from '../../types/settings';

interface LivePreviewProps {
  settings: ReadForAllSettings;
}

/**
 * Live reading preview reflecting typography and theme choices in real time.
 */
export const LivePreview: React.FC<LivePreviewProps> = ({ settings }) => {
  const fontMeta =
    FONT_OPTIONS[settings.fontFamily] ?? FONT_OPTIONS['atkinson-hyperlegible'];
  const palette = THEME_PALETTES[settings.theme] ?? THEME_PALETTES.light;

  return (
    <section
      aria-label="Live reading preview"
      className="rounded-2xl border border-[#DDE3E0] bg-white p-3.5 shadow-xs"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4F5D66]">
          <Eye size={14} aria-hidden="true" className="text-[#176068]" />
          <span>Live Preview</span>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            settings.enabled
              ? 'bg-[#E6F2F2] text-[#176068]'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {settings.enabled ? 'Active on page' : 'Paused on page'}
        </span>
      </div>

      <div
        data-testid="live-preview-box"
        className="max-h-36 overflow-y-auto rounded-xl border p-3.5 transition-colors"
        style={{
          backgroundColor: palette.surface,
          borderColor: palette.border,
          color: palette.text,
          fontFamily: fontMeta.cssFontFamily,
          fontSize: `${settings.fontSizePx}px`,
          letterSpacing: `${settings.letterSpacingEm}em`,
          wordSpacing: `${settings.wordSpacingEm}em`,
          lineHeight: settings.lineHeight,
        }}
      >
        <p style={{ marginTop: 0, marginBottom: `${settings.paragraphSpacingEm}em` }}>
          Clear spacing and balanced letterforms help your eyes glide smoothly
          across every sentence.
        </p>
        <p style={{ marginTop: 0, marginBottom: 0 }}>
          Adjust sliders below to tailor comfort for any article.
        </p>
      </div>
    </section>
  );
};
