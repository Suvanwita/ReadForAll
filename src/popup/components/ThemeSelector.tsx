import React from 'react';
import { Palette } from 'lucide-react';
import { THEME_LIST } from '../../settings/defaults';
import type { ReadingThemeId } from '../../types/settings';

interface ThemeSelectorProps {
  theme: ReadingThemeId;
  onChange: (theme: ReadingThemeId) => void;
}

/**
 * Reading appearance theme picker (Light, Warm Sepia, Dark).
 */
export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  theme,
  onChange,
}) => {
  return (
    <section
      aria-label="Reading appearance"
      className="rounded-2xl border border-[#DDE3E0] bg-white p-3.5 shadow-xs space-y-2.5"
    >
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4F5D66]">
        <Palette size={14} aria-hidden="true" className="text-[#176068]" />
        <span>Reading Appearance</span>
      </div>

      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Reading theme">
        {THEME_LIST.map((item) => {
          const selected = theme === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(item.id)}
              className={`flex flex-col items-center gap-1.5 rounded-xl border p-2.5 text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176068] ${
                selected
                  ? 'border-[#176068] ring-2 ring-[#176068]/20'
                  : 'border-[#DCE3E6] hover:border-[#B5C4C0]'
              }`}
              style={{
                backgroundColor: item.surface,
                color: item.text,
              }}
            >
              <span
                className="flex h-6 w-10 items-center justify-center rounded-md border text-[11px] font-bold"
                style={{
                  backgroundColor: item.background,
                  borderColor: item.border,
                  color: item.text,
                }}
              >
                Aa
              </span>
              <span className="text-xs font-bold leading-none">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
