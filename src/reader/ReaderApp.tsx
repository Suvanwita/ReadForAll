import React, { useRef } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Minus,
  Pause,
  Play,
  Plus,
  Square,
  Volume2,
} from 'lucide-react';
import { getFeatureConfig, getRegisteredFeatures } from '../features/registry';
import {
  FONT_OPTIONS,
  SETTINGS_BOUNDS,
  THEME_LIST,
  THEME_PALETTES,
} from '../settings/defaults';
import type { ExtractedArticle, SpeechStateSnapshot } from '../types/reader';
import type { ReadForAllSettings, ReadingThemeId } from '../types/settings';
import { ReaderArticle } from './ReaderArticle';

interface ReaderAppProps {
  article: ExtractedArticle | null;
  settings: ReadForAllSettings;
  speech: SpeechStateSnapshot;
  onClose: () => void;
  onUpdateSettings: (partial: Partial<ReadForAllSettings>) => void;
  onPlayArticle: () => void;
  onPauseSpeech: () => void;
  onResumeSpeech: () => void;
  onStopSpeech: () => void;
  onChangeVoice: (voiceURI: string) => void;
  onChangeRate: (rate: number) => void;
}

/**
 * Top-level distraction-free Reader Mode interface mounted in Shadow DOM.
 */
export const ReaderApp: React.FC<ReaderAppProps> = ({
  article,
  settings,
  speech,
  onClose,
  onUpdateSettings,
  onPlayArticle,
  onPauseSpeech,
  onResumeSpeech,
  onStopSpeech,
  onChangeVoice,
  onChangeRate,
}) => {
  const palette = THEME_PALETTES[settings.theme] ?? THEME_PALETTES.light;
  const fontMeta =
    FONT_OPTIONS[settings.fontFamily] ?? FONT_OPTIONS['atkinson-hyperlegible'];

  const cssVars: React.CSSProperties = {
    ['--rfa-reader-bg' as string]: palette.background,
    ['--rfa-reader-surface' as string]: palette.surface,
    ['--rfa-reader-fg' as string]: palette.text,
    ['--rfa-reader-muted' as string]: palette.mutedText,
    ['--rfa-reader-border' as string]: palette.border,
    ['--rfa-reader-link' as string]: palette.link,
    ['--rfa-font-family' as string]: fontMeta.cssFontFamily,
    ['--rfa-font-size' as string]: `${settings.fontSizePx}px`,
    ['--rfa-letter-spacing' as string]: `${settings.letterSpacingEm}em`,
    ['--rfa-word-spacing' as string]: `${settings.wordSpacingEm}em`,
    ['--rfa-line-height' as string]: String(settings.lineHeight),
    ['--rfa-paragraph-spacing' as string]: `${settings.paragraphSpacingEm}em`,
  };

  const adjustFontSize = (delta: number): void => {
    const next = Math.min(
      SETTINGS_BOUNDS.fontSizePx.max,
      Math.max(SETTINGS_BOUNDS.fontSizePx.min, settings.fontSizePx + delta),
    );
    onUpdateSettings({ fontSizePx: next });
  };

  const handleThemeChange = (theme: ReadingThemeId): void => {
    onUpdateSettings({ theme });
  };

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const registeredFeatures = getRegisteredFeatures();
  const isPlaying = speech.status === 'playing';
  const isPaused = speech.status === 'paused';
  const isSpeechUnsupported = speech.status === 'unsupported';

  return (
    <div
      ref={scrollContainerRef}
      className="rfa-reader-backdrop"
      style={cssVars}
      role="dialog"
      aria-modal="true"
      aria-label="ReadForAll Distraction-Free Reader Mode"
    >
      <div className="rfa-reader-toolbar">
        <div className="rfa-toolbar-group">
          <button
            type="button"
            className="rfa-btn"
            onClick={onClose}
            aria-label="Close Reader Mode and return to page"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to page</span>
          </button>

          <span className="rfa-divider" aria-hidden="true" />

          <span className="rfa-brand">
            <BookOpen size={16} aria-hidden="true" />
            <span>ReadForAll Reader</span>
          </span>
        </div>

        <div className="rfa-toolbar-group">
          {/* Quick font size adjustment */}
          <button
            type="button"
            className="rfa-btn"
            onClick={() => adjustFontSize(-2)}
            disabled={settings.fontSizePx <= SETTINGS_BOUNDS.fontSizePx.min}
            aria-label="Decrease font size"
          >
            <Minus size={14} aria-hidden="true" />
            <span>A</span>
          </button>
          <span
            style={{ fontSize: '13px', fontWeight: 600, minWidth: '40px', textAlign: 'center' }}
            aria-live="polite"
          >
            {settings.fontSizePx}px
          </span>
          <button
            type="button"
            className="rfa-btn"
            onClick={() => adjustFontSize(2)}
            disabled={settings.fontSizePx >= SETTINGS_BOUNDS.fontSizePx.max}
            aria-label="Increase font size"
          >
            <Plus size={14} aria-hidden="true" />
            <span>A</span>
          </button>

          <span className="rfa-divider" aria-hidden="true" />

          {/* Theme quick-switcher */}
          {THEME_LIST.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`rfa-btn ${settings.theme === item.id ? 'rfa-btn-active' : ''}`}
              onClick={() => handleThemeChange(item.id)}
              aria-pressed={settings.theme === item.id}
            >
              {item.label}
            </button>
          ))}

          <span className="rfa-divider" aria-hidden="true" />

          {/* Article Text-to-Speech controls */}
          {!isSpeechUnsupported ? (
            <>
              {isPlaying ? (
                <button
                  type="button"
                  className="rfa-btn rfa-btn-primary"
                  onClick={onPauseSpeech}
                >
                  <Pause size={14} aria-hidden="true" />
                  <span>Pause</span>
                </button>
              ) : isPaused ? (
                <button
                  type="button"
                  className="rfa-btn rfa-btn-primary"
                  onClick={onResumeSpeech}
                >
                  <Play size={14} aria-hidden="true" />
                  <span>Resume</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="rfa-btn rfa-btn-primary"
                  onClick={onPlayArticle}
                  disabled={!article?.textContent}
                >
                  <Volume2 size={14} aria-hidden="true" />
                  <span>Listen</span>
                </button>
              )}

              {(isPlaying || isPaused) && (
                <button
                  type="button"
                  className="rfa-btn"
                  onClick={onStopSpeech}
                  aria-label="Stop speech playback"
                >
                  <Square size={13} aria-hidden="true" />
                  <span>Stop</span>
                </button>
              )}

              {speech.voices.length > 0 && (
                <select
                  className="rfa-select"
                  aria-label="Speech voice"
                  value={speech.activeVoiceURI}
                  onChange={(e) => onChangeVoice(e.target.value)}
                >
                  <option value="">System default voice</option>
                  {speech.voices.map((voice) => (
                    <option key={voice.voiceURI} value={voice.voiceURI}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </select>
              )}

              <select
                className="rfa-select"
                aria-label="Speech rate"
                value={String(speech.rate)}
                onChange={(e) => onChangeRate(Number(e.target.value))}
                style={{ maxWidth: '88px' }}
              >
                {[0.8, 1.0, 1.2, 1.5, 1.8].map((r) => (
                  <option key={r} value={String(r)}>
                    {r.toFixed(1)}x
                  </option>
                ))}
              </select>
            </>
          ) : (
            <span className="rfa-status-pill">TTS unavailable</span>
          )}
        </div>
        {registeredFeatures.map((feature) => {
          const config = getFeatureConfig(settings, feature);
          if (!config.enabled || !feature.ReaderToolbarSlot) return null;
          const Slot = feature.ReaderToolbarSlot;
          return (
            <Slot
              key={feature.id}
              config={config}
              article={article}
              settings={settings}
              scrollContainerRef={scrollContainerRef}
            />
          );
        })}
      </div>

      <main className="rfa-reader-container">
        {registeredFeatures.map((feature) => {
          const config = getFeatureConfig(settings, feature);
          if (!config.enabled || !feature.ReaderHeaderSlot) return null;
          const HeaderSlot = feature.ReaderHeaderSlot;
          return (
            <HeaderSlot
              key={feature.id}
              config={config}
              article={article}
              settings={settings}
              scrollContainerRef={scrollContainerRef}
            />
          );
        })}
        <ReaderArticle article={article} onClose={onClose} />
      </main>
    </div>
  );
};
