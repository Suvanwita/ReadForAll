import React from 'react';
import { ExternalLink, RotateCcw } from 'lucide-react';

interface FooterProps {
  justReset: boolean;
  onReset: () => void;
}

const GITHUB_REPO_URL = 'https://github.com/Suvanwita/ReadForAll';

/**
 * Popup footer with functional settings reset and open-source repository link.
 */
export const Footer: React.FC<FooterProps> = ({ justReset, onReset }) => {
  return (
    <footer className="flex items-center justify-between gap-3 px-1 pt-0.5 pb-1 text-xs">
      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3E6] bg-white px-3 py-1.5 font-semibold text-[#1B2428] transition-colors hover:bg-[#F1F4F2] cursor-pointer"
      >
        <RotateCcw size={13} aria-hidden="true" />
        <span>{justReset ? 'Settings reset' : 'Reset settings'}</span>
      </button>

      <a
        href={GITHUB_REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold text-[#52616A] transition-colors hover:bg-white hover:text-[#176068]"
      >
        <span>GitHub</span>
        <ExternalLink size={13} aria-hidden="true" />
      </a>
    </footer>
  );
};
