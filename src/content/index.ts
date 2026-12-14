import { getFeatureConfig, getRegisteredFeatures } from '../features/registry';
import { DEFAULT_SETTINGS } from '../settings/defaults';
import {
  loadSettings,
  saveSettings,
  subscribeToSettingsChanges,
} from '../settings/settings';
import { SpeechEngine } from '../speech/speech-engine';
import type { ExtractedArticle } from '../types/reader';
import type { ActionResponse, ExtensionMessage, PageStatusResponse } from '../types/messages';
import type { ReadForAllSettings } from '../types/settings';
import { getSelectedPageText } from '../utils/dom';
import {
  extractArticleFromDocument,
  extractReadableText,
  ReaderModeController,
} from './reader-mode';
import { ReadingRulerController } from './reading-ruler';
import { TypographyEngine } from './typography';

declare global {
  interface Window {
    __readForAllInitialized?: boolean;
  }
}

function initReadForAllContent(): void {
  // Guard against duplicate injection when chrome.scripting.executeScript runs.
  if (window.__readForAllInitialized) return;
  window.__readForAllInitialized = true;

  let currentSettings: ReadForAllSettings = { ...DEFAULT_SETTINGS };

  const typography = new TypographyEngine();
  const ruler = new ReadingRulerController();
  const speech = new SpeechEngine(
    currentSettings.speech.voiceURI,
    currentSettings.speech.rate,
  );

  const registeredFeatures = getRegisteredFeatures();

  const applyAll = (next: ReadForAllSettings): void => {
    currentSettings = next;
    typography.apply(next);
    ruler.update(next.enabled, next.ruler);
    speech.setOptions({
      voiceURI: next.speech.voiceURI,
      rate: next.speech.rate,
    });
    readerMode.updateSettings(next);

    let cachedArticle: ExtractedArticle | null | undefined;
    const pageContext = {
      settings: next,
      getArticle: () => {
        if (cachedArticle === undefined) {
          cachedArticle = extractArticleFromDocument(
            document,
            window.location.href,
          );
        }
        return cachedArticle;
      },
    };

    for (const feature of registeredFeatures) {
      const config = getFeatureConfig(next, feature);
      const active = next.enabled && config.enabled;
      if (feature.applyOnPage) {
        feature.applyOnPage(active, config, pageContext);
      } else if (!active && feature.cleanupOnPage) {
        feature.cleanupOnPage();
      }
    }
  };

  const readerMode = new ReaderModeController(
    currentSettings,
    speech,
    (updated) => {
      applyAll(updated);
    },
  );

  void loadSettings().then((loaded) => {
    applyAll(loaded);
  });

  subscribeToSettingsChanges((updated) => {
    applyAll(updated);
  });

  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener(
      (
        message: ExtensionMessage,
        _sender,
        sendResponse: (response: ActionResponse | PageStatusResponse) => void,
      ) => {
        switch (message.type) {
          case 'SETTINGS_UPDATED': {
            applyAll(message.settings);
            sendResponse({ ok: true, readerActive: readerMode.isOpen() });
            return false;
          }

          case 'TOGGLE_READER_MODE': {
            const readerActive = readerMode.toggle(currentSettings);
            sendResponse({
              ok: true,
              readerActive,
              speech: speech.getSnapshot(),
            });
            return false;
          }

          case 'TOGGLE_RULER': {
            const nextSettings: ReadForAllSettings = {
              ...currentSettings,
              enabled: true,
              ruler: {
                ...currentSettings.ruler,
                enabled: !currentSettings.ruler.enabled,
              },
            };
            applyAll(nextSettings);
            void saveSettings(nextSettings);
            sendResponse({ ok: true, readerActive: readerMode.isOpen() });
            return false;
          }

          case 'GET_PAGE_STATUS': {
            sendResponse({
              ok: true,
              readerActive: readerMode.isOpen(),
              rulerActive: ruler.isEnabled(),
              speech: speech.getSnapshot(),
            });
            return false;
          }

          case 'TTS_PLAY_SELECTION': {
            const selected = getSelectedPageText();
            const snapshot = speech.speak(selected, 'selection', {
              voiceURI: message.voiceURI ?? currentSettings.speech.voiceURI,
              rate: message.rate ?? currentSettings.speech.rate,
            });
            sendResponse({ ok: snapshot.status !== 'error', speech: snapshot });
            return false;
          }

          case 'TTS_PLAY_ARTICLE': {
            const text = extractReadableText(document, window.location.href);
            const snapshot = speech.speak(text, 'article', {
              voiceURI: message.voiceURI ?? currentSettings.speech.voiceURI,
              rate: message.rate ?? currentSettings.speech.rate,
            });
            sendResponse({ ok: snapshot.status !== 'error', speech: snapshot });
            return false;
          }

          case 'TTS_PAUSE': {
            sendResponse({ ok: true, speech: speech.pause() });
            return false;
          }

          case 'TTS_RESUME': {
            sendResponse({ ok: true, speech: speech.resume() });
            return false;
          }

          case 'TTS_STOP': {
            sendResponse({ ok: true, speech: speech.stop() });
            return false;
          }

          case 'TTS_GET_STATE': {
            sendResponse({ ok: true, speech: speech.getSnapshot() });
            return false;
          }

          case 'TTS_UPDATE_OPTIONS': {
            speech.setOptions({
              voiceURI: message.voiceURI,
              rate: message.rate,
            });
            sendResponse({ ok: true, speech: speech.getSnapshot() });
            return false;
          }

          default:
            return false;
        }
      },
    );
  }
}

initReadForAllContent();
