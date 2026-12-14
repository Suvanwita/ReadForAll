import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_SETTINGS } from '../settings/defaults';
import { loadSettings, resetSettings, saveSettings } from '../settings/settings';
import type { FeatureConfig } from '../types/features';
import type { ActionResponse, PageStatusResponse } from '../types/messages';
import type { SpeechStateSnapshot, SpeechVoiceInfo } from '../types/reader';
import type { ReadForAllSettings, ReadingRulerSettings } from '../types/settings';
import { sendMessageToActiveTab } from '../utils/messaging';
import { AssistanceControls } from './components/AssistanceControls';
import { FeaturePluginsSection } from './components/FeaturePluginsSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LivePreview } from './components/LivePreview';
import { ThemeSelector } from './components/ThemeSelector';
import { TypographyControls } from './components/TypographyControls';

function getLocalVoices(): SpeechVoiceInfo[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  try {
    return window.speechSynthesis.getVoices().map((v) => ({
      voiceURI: v.voiceURI,
      name: v.name,
      lang: v.lang,
      localService: v.localService,
    }));
  } catch {
    return [];
  }
}

const INITIAL_SPEECH: SpeechStateSnapshot = {
  status:
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? 'idle'
      : 'unsupported',
  source: null,
  activeVoiceURI: '',
  rate: DEFAULT_SETTINGS.speech.rate,
  voices: getLocalVoices(),
  hasSelection: false,
};

/**
 * Main ReadForAll extension popup interface.
 */
export const App: React.FC = () => {
  const [settings, setSettings] = useState<ReadForAllSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [readerActive, setReaderActive] = useState(false);
  const [pageRestricted, setPageRestricted] = useState(false);
  const [speech, setSpeech] = useState<SpeechStateSnapshot>(INITIAL_SPEECH);
  const [justReset, setJustReset] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  const syncSpeechFromTabOrLocal = useCallback(
    (tabSpeech?: SpeechStateSnapshot) => {
      if (tabSpeech) {
        setSpeech((prev) => ({
          ...tabSpeech,
          voices:
            tabSpeech.voices.length > 0 ? tabSpeech.voices : prev.voices,
        }));
      }
    },
    [],
  );

  useEffect(() => {
    let mounted = true;

    const init = async (): Promise<void> => {
      const stored = await loadSettings();
      if (!mounted) return;
      setSettings(stored);
      setLoaded(true);

      const statusResp = await sendMessageToActiveTab<PageStatusResponse>({
        type: 'GET_PAGE_STATUS',
      });
      if (!mounted) return;

      if (statusResp && statusResp.ok) {
        setPageRestricted(false);
        setReaderActive(statusResp.readerActive);
        syncSpeechFromTabOrLocal(statusResp.speech);
      } else if (
        typeof chrome !== 'undefined' &&
        typeof chrome.tabs?.query === 'function'
      ) {
        // Detect chrome://, edge://, or extension pages where content scripts don't run.
        setPageRestricted(true);
      }
    };

    void init();

    const refreshVoices = (): void => {
      const localVoices = getLocalVoices();
      if (localVoices.length > 0) {
        setSpeech((prev) => ({ ...prev, voices: localVoices }));
      }
    };

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    }

    return () => {
      mounted = false;
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.removeEventListener?.(
          'voiceschanged',
          refreshVoices,
        );
      }
    };
  }, [syncSpeechFromTabOrLocal]);

  // Poll speech status lightly while actively playing so Pause/Stop stays synchronized.
  useEffect(() => {
    if (speech.status !== 'playing' && speech.status !== 'paused') {
      return;
    }
    const timer = window.setInterval(async () => {
      const resp = await sendMessageToActiveTab<ActionResponse>({
        type: 'TTS_GET_STATE',
      });
      if (resp?.speech) {
        syncSpeechFromTabOrLocal(resp.speech);
      }
    }, 800);
    return () => window.clearInterval(timer);
  }, [speech.status, syncSpeechFromTabOrLocal]);

  const commitSettings = useCallback(async (next: ReadForAllSettings) => {
    setSettings(next);
    const saved = await saveSettings(next);
    setSettings(saved);
    await sendMessageToActiveTab({ type: 'SETTINGS_UPDATED', settings: saved });
  }, []);

  const handleUpdatePartial = useCallback(
    (partial: Partial<ReadForAllSettings>) => {
      const next: ReadForAllSettings = {
        ...settings,
        ...partial,
        ruler: { ...settings.ruler, ...(partial.ruler ?? {}) },
        speech: { ...settings.speech, ...(partial.speech ?? {}) },
        features: { ...settings.features, ...(partial.features ?? {}) },
      };
      void commitSettings(next);
    },
    [commitSettings, settings],
  );

  const handleUpdateFeature = useCallback(
    (featureId: string, partial: Partial<FeatureConfig>) => {
      const currentFeature = settings.features?.[featureId] ?? { enabled: false };
      const next: ReadForAllSettings = {
        ...settings,
        enabled: partial.enabled === true ? true : settings.enabled,
        features: {
          ...settings.features,
          [featureId]: {
            ...currentFeature,
            ...partial,
          },
        },
      };
      void commitSettings(next);
    },
    [commitSettings, settings],
  );

  const handleUpdateRuler = useCallback(
    (partial: Partial<ReadingRulerSettings>) => {
      const next: ReadForAllSettings = {
        ...settings,
        // Turning the ruler on automatically ensures master extension switch is on.
        enabled: partial.enabled === true ? true : settings.enabled,
        ruler: { ...settings.ruler, ...partial },
      };
      void commitSettings(next);
    },
    [commitSettings, settings],
  );

  const handleToggleReaderMode = useCallback(async () => {
    const resp = await sendMessageToActiveTab<ActionResponse>({
      type: 'TOGGLE_READER_MODE',
    });
    if (resp && typeof resp.readerActive === 'boolean') {
      setReaderActive(resp.readerActive);
      syncSpeechFromTabOrLocal(resp.speech);
    }
  }, [syncSpeechFromTabOrLocal]);

  const handlePlaySelection = useCallback(async () => {
    const resp = await sendMessageToActiveTab<ActionResponse>({
      type: 'TTS_PLAY_SELECTION',
      voiceURI: settings.speech.voiceURI,
      rate: settings.speech.rate,
    });
    if (resp?.speech) syncSpeechFromTabOrLocal(resp.speech);
  }, [settings.speech.rate, settings.speech.voiceURI, syncSpeechFromTabOrLocal]);

  const handlePlayArticle = useCallback(async () => {
    const resp = await sendMessageToActiveTab<ActionResponse>({
      type: 'TTS_PLAY_ARTICLE',
      voiceURI: settings.speech.voiceURI,
      rate: settings.speech.rate,
    });
    if (resp?.speech) syncSpeechFromTabOrLocal(resp.speech);
  }, [settings.speech.rate, settings.speech.voiceURI, syncSpeechFromTabOrLocal]);

  const handlePauseSpeech = useCallback(async () => {
    const resp = await sendMessageToActiveTab<ActionResponse>({
      type: 'TTS_PAUSE',
    });
    if (resp?.speech) syncSpeechFromTabOrLocal(resp.speech);
  }, [syncSpeechFromTabOrLocal]);

  const handleResumeSpeech = useCallback(async () => {
    const resp = await sendMessageToActiveTab<ActionResponse>({
      type: 'TTS_RESUME',
    });
    if (resp?.speech) syncSpeechFromTabOrLocal(resp.speech);
  }, [syncSpeechFromTabOrLocal]);

  const handleStopSpeech = useCallback(async () => {
    const resp = await sendMessageToActiveTab<ActionResponse>({
      type: 'TTS_STOP',
    });
    if (resp?.speech) syncSpeechFromTabOrLocal(resp.speech);
  }, [syncSpeechFromTabOrLocal]);

  const handleChangeVoice = useCallback(
    async (voiceURI: string) => {
      handleUpdatePartial({ speech: { ...settings.speech, voiceURI } });
      const resp = await sendMessageToActiveTab<ActionResponse>({
        type: 'TTS_UPDATE_OPTIONS',
        voiceURI,
      });
      if (resp?.speech) syncSpeechFromTabOrLocal(resp.speech);
    },
    [handleUpdatePartial, settings.speech, syncSpeechFromTabOrLocal],
  );

  const handleChangeRate = useCallback(
    async (rate: number) => {
      handleUpdatePartial({ speech: { ...settings.speech, rate } });
      const resp = await sendMessageToActiveTab<ActionResponse>({
        type: 'TTS_UPDATE_OPTIONS',
        rate,
      });
      if (resp?.speech) syncSpeechFromTabOrLocal(resp.speech);
    },
    [handleUpdatePartial, settings.speech, syncSpeechFromTabOrLocal],
  );

  const handleReset = useCallback(async () => {
    const defaults = await resetSettings();
    setSettings(defaults);
    await sendMessageToActiveTab({
      type: 'SETTINGS_UPDATED',
      settings: defaults,
    });
    await sendMessageToActiveTab({ type: 'TTS_STOP' });
    setJustReset(true);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => setJustReset(false), 1800);
  }, []);

  return (
    <div
      className="min-h-screen bg-[#F6F7F4] p-3 text-[#1B2428] space-y-3"
      data-loaded={loaded ? 'true' : 'false'}
    >
      <Header
        enabled={settings.enabled}
        onToggleEnabled={(enabled) => handleUpdatePartial({ enabled })}
      />

      <LivePreview settings={settings} />

      <TypographyControls
        settings={settings}
        onChange={handleUpdatePartial}
      />

      <ThemeSelector
        theme={settings.theme}
        onChange={(theme) => handleUpdatePartial({ theme })}
      />

      <AssistanceControls
        settings={settings}
        readerActive={readerActive}
        pageRestricted={pageRestricted}
        speech={speech}
        onUpdateRuler={handleUpdateRuler}
        onToggleReaderMode={handleToggleReaderMode}
        onPlaySelection={handlePlaySelection}
        onPlayArticle={handlePlayArticle}
        onPauseSpeech={handlePauseSpeech}
        onResumeSpeech={handleResumeSpeech}
        onStopSpeech={handleStopSpeech}
        onChangeVoice={handleChangeVoice}
        onChangeRate={handleChangeRate}
      />

      <FeaturePluginsSection
        settings={settings}
        onUpdateFeature={handleUpdateFeature}
      />

      <Footer justReset={justReset} onReset={handleReset} />
    </div>
  );
};
