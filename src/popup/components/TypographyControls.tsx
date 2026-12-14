import React from 'react';
import { Type } from 'lucide-react';
import { FONT_OPTION_LIST, SETTINGS_BOUNDS } from '../../settings/defaults';
import type { FontFamilyId, ReadForAllSettings } from '../../types/settings';

interface TypographyControlsProps {
  settings: ReadForAllSettings;
  onChange: (partial: Partial<ReadForAllSettings>) => void;
}

interface SliderRowProps {
  id: string;
  label: string;
  valueDisplay: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  id,
  label,
  valueDisplay,
  value,
  min,
  max,
  step,
  onChange,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <label htmlFor={id} className="font-semibold text-[#1B2428]">
        {label}
      </label>
      <span className="rounded-md bg-[#F1F4F2] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#176068]">
        {valueDisplay}
      </span>
    </div>
    <input
      id={id}
      type="range"
      className="rfa-range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  </div>
);

/**
 * Font family selector and fine-grained spacing sliders.
 */
export const TypographyControls: React.FC<TypographyControlsProps> = ({
  settings,
  onChange,
}) => {
  return (
    <section
      aria-label="Typography controls"
      className="rounded-2xl border border-[#DDE3E0] bg-white p-3.5 shadow-xs space-y-3.5"
    >
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4F5D66]">
        <Type size={14} aria-hidden="true" className="text-[#176068]" />
        <span>Typography</span>
      </div>

      {/* Font selector */}
      <div className="space-y-1.5">
        <label
          htmlFor="rfa-font-select"
          className="block text-xs font-semibold text-[#1B2428]"
        >
          Font family
        </label>
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Font family">
          {FONT_OPTION_LIST.map((font) => {
            const selected = settings.fontFamily === font.id;
            return (
              <button
                key={font.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange({ fontFamily: font.id as FontFamilyId })}
                className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176068] ${
                  selected
                    ? 'border-[#176068] bg-[#E6F2F2]/75 text-[#124D54] shadow-2xs'
                    : 'border-[#DCE3E6] bg-[#FAFBF9] text-[#1B2428] hover:border-[#B5C4C0]'
                }`}
              >
                <span
                  className="text-[13px] font-bold leading-snug"
                  style={{ fontFamily: font.cssFontFamily }}
                >
                  {font.label}
                </span>
                <span className="mt-0.5 text-[10.5px] leading-tight text-[#52616A]">
                  {font.id === 'atkinson-hyperlegible'
                    ? 'Braille Institute'
                    : font.id === 'opendyslexic'
                      ? 'Weighted letters'
                      : font.id === 'arial'
                        ? 'Classic sans'
                        : 'Wide screen sans'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 pt-1">
        <SliderRow
          id="rfa-font-size"
          label="Font size"
          valueDisplay={`${settings.fontSizePx}px`}
          value={settings.fontSizePx}
          min={SETTINGS_BOUNDS.fontSizePx.min}
          max={SETTINGS_BOUNDS.fontSizePx.max}
          step={SETTINGS_BOUNDS.fontSizePx.step}
          onChange={(fontSizePx) => onChange({ fontSizePx })}
        />

        <SliderRow
          id="rfa-letter-spacing"
          label="Letter spacing"
          valueDisplay={`${settings.letterSpacingEm.toFixed(2)}em`}
          value={settings.letterSpacingEm}
          min={SETTINGS_BOUNDS.letterSpacingEm.min}
          max={SETTINGS_BOUNDS.letterSpacingEm.max}
          step={SETTINGS_BOUNDS.letterSpacingEm.step}
          onChange={(letterSpacingEm) => onChange({ letterSpacingEm })}
        />

        <SliderRow
          id="rfa-word-spacing"
          label="Word spacing"
          valueDisplay={`${settings.wordSpacingEm.toFixed(2)}em`}
          value={settings.wordSpacingEm}
          min={SETTINGS_BOUNDS.wordSpacingEm.min}
          max={SETTINGS_BOUNDS.wordSpacingEm.max}
          step={SETTINGS_BOUNDS.wordSpacingEm.step}
          onChange={(wordSpacingEm) => onChange({ wordSpacingEm })}
        />

        <SliderRow
          id="rfa-line-height"
          label="Line height"
          valueDisplay={settings.lineHeight.toFixed(1)}
          value={settings.lineHeight}
          min={SETTINGS_BOUNDS.lineHeight.min}
          max={SETTINGS_BOUNDS.lineHeight.max}
          step={SETTINGS_BOUNDS.lineHeight.step}
          onChange={(lineHeight) => onChange({ lineHeight })}
        />

        <SliderRow
          id="rfa-paragraph-spacing"
          label="Paragraph spacing"
          valueDisplay={`${settings.paragraphSpacingEm.toFixed(1)}em`}
          value={settings.paragraphSpacingEm}
          min={SETTINGS_BOUNDS.paragraphSpacingEm.min}
          max={SETTINGS_BOUNDS.paragraphSpacingEm.max}
          step={SETTINGS_BOUNDS.paragraphSpacingEm.step}
          onChange={(paragraphSpacingEm) => onChange({ paragraphSpacingEm })}
        />
      </div>
    </section>
  );
};
