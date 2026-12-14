import React from 'react';
import {
  BookOpen,
  Highlighter,
  Pause,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import { RULER_COLOR_PRESETS, SETTINGS_BOUNDS } from '../../settings/defaults';
import type { SpeechStateSnapshot } from '../../types/reader';
import type { ReadForAllSettings, ReadingRulerSettings } from '../../types/settings';

interface AssistanceControlsProps {
  settings: ReadForAllSettings;
  readerActive: boolean;
  pageRestricted: boolean;
  speech: SpeechStateSnapshot;
  onUpdateRuler: (partial: Partial<ReadingRulerSettings>) => void;
  onToggleReaderMode: () => void;
  onPlaySelection: () => void;
  onPlayArticle: () => void;
  onPauseSpeech: () => void;
  onResumeSpeech: () => void;
  onStopSpeech: () => void;
  onChangeVoice: (voiceURI: string) => void;
  onChangeRate: (rate: number) => void;
}

/**
 * Reading assistance tools: interactive reading ruler, text-to-speech, and reader mode.
 */
export const AssistanceControls: React.FC<AssistanceControlsProps> = ({
  settings,
  readerActive,
  pageRestricted,
  speech,
  onUpdateRuler,
  onToggleReaderMode,
  onPlaySelection,
  onPlayArticle,
  onPauseSpeech,
  onResumeSpeech,
  onStopSpeech,
  onChangeVoice,
  onChangeRate,
}) => {
  const isPlaying = speech.status === 'playing';
  const isPaused = speech.status === 'paused';
  const isUnsupported = speech.status === 'unsupported';

  return (
    <section
      aria-label="Reading assistance tools"
      className="rounded-2xl border border-[#DDE3E0] bg-white p-3.5 shadow-xs space-y-4"
    >
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4F5D66]">
        <Highlighter size={14} aria-hidden="true" className="text-[#176068]" />
        <span>Reading Assistance</span>
      </div>

      {/* 1. Reading Ruler */}
      <div className="rounded-xl border border-[#E6ECE9] bg-[#FAFBF9] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#1B2428]">Reading Ruler</p>
            <p className="text-[11px] text-[#52616A]">
              Follows pointer or <kbd className="font-mono">Alt+↑/↓</kbd>
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.ruler.enabled}
            aria-label={
              settings.ruler.enabled
                ? 'Disable reading ruler'
                : 'Enable reading ruler'
            }
            onClick={() => onUpdateRuler({ enabled: !settings.ruler.enabled })}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176068] ${
              settings.ruler.enabled
                ? 'border-[#176068] bg-[#176068]'
                : 'border-[#CBD5D2] bg-[#DCE3E0]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                settings.ruler.enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="space-y-2.5 pt-1">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="rfa-ruler-height" className="font-semibold text-[#1B2428]">
                Strip height
              </label>
              <span className="font-mono font-semibold text-[#176068]">
                {settings.ruler.heightPx}px
              </span>
            </div>
            <input
              id="rfa-ruler-height"
              type="range"
              className="rfa-range"
              min={SETTINGS_BOUNDS.rulerHeightPx.min}
              max={SETTINGS_BOUNDS.rulerHeightPx.max}
              step={SETTINGS_BOUNDS.rulerHeightPx.step}
              value={settings.ruler.heightPx}
              onChange={(e) =>
                onUpdateRuler({ heightPx: Number(e.target.value) })
              }
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="rfa-ruler-opacity" className="font-semibold text-[#1B2428]">
                Opacity
              </label>
              <span className="font-mono font-semibold text-[#176068]">
                {Math.round(settings.ruler.opacity * 100)}%
              </span>
            </div>
            <input
              id="rfa-ruler-opacity"
              type="range"
              className="rfa-range"
              min={SETTINGS_BOUNDS.rulerOpacity.min}
              max={SETTINGS_BOUNDS.rulerOpacity.max}
              step={SETTINGS_BOUNDS.rulerOpacity.step}
              value={settings.ruler.opacity}
              onChange={(e) =>
                onUpdateRuler({ opacity: Number(e.target.value) })
              }
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[11px] font-semibold text-[#1B2428]">
              Color
            </span>
            <div className="flex items-center gap-1.5">
              {RULER_COLOR_PRESETS.map((preset) => {
                const active =
                  settings.ruler.backgroundColor.toLowerCase() ===
                  preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    title={preset.label}
                    aria-label={`Ruler color ${preset.label}`}
                    aria-pressed={active}
                    onClick={() =>
                      onUpdateRuler({ backgroundColor: preset.hex })
                    }
                    className={`h-5 w-5 rounded-full border cursor-pointer transition-transform ${
                      active
                        ? 'scale-110 border-[#176068] ring-2 ring-[#176068]/30'
                        : 'border-slate-300 hover:scale-105'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                );
              })}
              <input
                type="color"
                aria-label="Custom reading ruler color"
                value={settings.ruler.backgroundColor}
                onChange={(e) =>
                  onUpdateRuler({ backgroundColor: e.target.value })
                }
                className="h-5 w-6 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Text-to-Speech */}
      <div className="rounded-xl border border-[#E6ECE9] bg-[#FAFBF9] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Volume2 size={14} aria-hidden="true" className="text-[#176068]" />
            <p className="text-xs font-bold text-[#1B2428]">Text-to-Speech</p>
          </div>
          <span
            className="text-[11px] font-semibold text-[#52616A]"
            aria-live="polite"
          >
            {isUnsupported
              ? 'Unavailable'
              : isPlaying
                ? `Reading ${speech.source ?? 'text'}...`
                : isPaused
                  ? 'Paused'
                  : 'Ready'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {!isPlaying && !isPaused ? (
            <>
              <button
                type="button"
                disabled={isUnsupported || pageRestricted}
                onClick={onPlayArticle}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#176068] px-2.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#124D54] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                <Play size={13} aria-hidden="true" />
                <span>Read Article</span>
              </button>
              <button
                type="button"
                disabled={isUnsupported || pageRestricted}
                onClick={onPlaySelection}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5D2] bg-white px-2.5 py-2 text-xs font-bold text-[#1B2428] transition-colors hover:bg-[#F1F4F2] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                <Play size={13} aria-hidden="true" />
                <span>Read Selection</span>
              </button>
            </>
          ) : (
            <>
              {isPlaying ? (
                <button
                  type="button"
                  onClick={onPauseSpeech}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#176068] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#124D54] cursor-pointer"
                >
                  <Pause size={13} aria-hidden="true" />
                  <span>Pause</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onResumeSpeech}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#176068] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#124D54] cursor-pointer"
                >
                  <Play size={13} aria-hidden="true" />
                  <span>Resume</span>
                </button>
              )}
              <button
                type="button"
                onClick={onStopSpeech}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5D2] bg-white px-3 py-2 text-xs font-bold text-[#1B2428] transition-colors hover:bg-[#F1F4F2] cursor-pointer"
              >
                <Square size={12} aria-hidden="true" />
                <span>Stop</span>
              </button>
            </>
          )}
        </div>

        {speech.errorMessage && (
          <p className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
            {speech.errorMessage}
          </p>
        )}

        <div className="space-y-2 pt-0.5">
          <div className="space-y-1">
            <label
              htmlFor="rfa-tts-voice"
              className="block text-[11px] font-semibold text-[#1B2428]"
            >
              Voice
            </label>
            <select
              id="rfa-tts-voice"
              disabled={isUnsupported || speech.voices.length === 0}
              value={settings.speech.voiceURI}
              onChange={(e) => onChangeVoice(e.target.value)}
              className="w-full rounded-lg border border-[#DCE3E6] bg-white px-2.5 py-1.5 text-xs text-[#1B2428] disabled:bg-slate-100 disabled:text-slate-500"
            >
              {speech.voices.length === 0 ? (
                <option value="">No system voices available</option>
              ) : (
                <>
                  <option value="">Browser default voice</option>
                  {speech.voices.map((voice) => (
                    <option key={voice.voiceURI} value={voice.voiceURI}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="rfa-tts-rate" className="font-semibold text-[#1B2428]">
                Speech rate
              </label>
              <span className="font-mono font-semibold text-[#176068]">
                {settings.speech.rate.toFixed(1)}x
              </span>
            </div>
            <input
              id="rfa-tts-rate"
              type="range"
              className="rfa-range"
              min={SETTINGS_BOUNDS.speechRate.min}
              max={SETTINGS_BOUNDS.speechRate.max}
              step={SETTINGS_BOUNDS.speechRate.step}
              value={settings.speech.rate}
              onChange={(e) => onChangeRate(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      {/* 3. Distraction-Free Reader Mode */}
      <button
        type="button"
        disabled={pageRestricted}
        onClick={onToggleReaderMode}
        className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
          readerActive
            ? 'border border-[#176068] bg-[#E6F2F2] text-[#124D54] hover:bg-[#D5EBEB]'
            : 'bg-[#1B2428] text-white hover:bg-[#2B373D]'
        }`}
      >
        <BookOpen size={15} aria-hidden="true" />
        <span>
          {readerActive ? 'Close Reader Mode' : 'Open Distraction-Free Reader'}
        </span>
      </button>

      {pageRestricted && (
        <p className="text-[11px] text-[#52616A] text-center leading-snug">
          Reader Mode and Speech run on standard web pages (http/https).
        </p>
      )}
    </section>
  );
};
