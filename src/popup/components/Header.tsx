import React from 'react';
import { getExtensionResourceUrl } from '../../utils/dom';

interface HeaderProps {
  enabled: boolean;
  onToggleEnabled: (enabled: boolean) => void;
}

/**
 * Top bar with ReadForAll brand identity and master enable/disable switch.
 */
export const Header: React.FC<HeaderProps> = ({ enabled, onToggleEnabled }) => {
  const iconUrl = getExtensionResourceUrl('icons/icon.svg');

  return (
    <header className="flex items-center justify-between gap-3 rounded-2xl border border-[#DDE3E0] bg-white px-4 py-3 shadow-xs">
      <div className="flex items-center gap-3 min-w-0">
        <img
          src={iconUrl}
          alt="ReadForAll logo"
          className="h-9 w-9 shrink-0 rounded-xl"
        />
        <div className="min-w-0">
          <h1 className="text-[15px] font-bold tracking-tight text-[#1B2428] leading-tight">
            ReadForAll
          </h1>
          <p className="text-[11.5px] text-[#52616A] leading-snug truncate">
            Making the web readable for everyone
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={enabled ? 'Disable ReadForAll' : 'Enable ReadForAll'}
        onClick={() => onToggleEnabled(!enabled)}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176068] ${
          enabled
            ? 'border-[#176068] bg-[#176068]'
            : 'border-[#CBD5D2] bg-[#DCE3E0]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
            enabled ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </header>
  );
};
