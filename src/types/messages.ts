import type { ReadForAllSettings } from './settings';
import type { SpeechStateSnapshot } from './reader';

export type ExtensionMessage =
  | { type: 'SETTINGS_UPDATED'; settings: ReadForAllSettings }
  | { type: 'TOGGLE_READER_MODE' }
  | { type: 'TOGGLE_RULER' }
  | { type: 'GET_PAGE_STATUS' }
  | { type: 'TTS_PLAY_SELECTION'; voiceURI?: string; rate?: number }
  | { type: 'TTS_PLAY_ARTICLE'; voiceURI?: string; rate?: number }
  | { type: 'TTS_PAUSE' }
  | { type: 'TTS_RESUME' }
  | { type: 'TTS_STOP' }
  | { type: 'TTS_GET_STATE' }
  | { type: 'TTS_UPDATE_OPTIONS'; voiceURI?: string; rate?: number };

export interface PageStatusResponse {
  ok: true;
  readerActive: boolean;
  rulerActive: boolean;
  speech: SpeechStateSnapshot;
}

export interface ActionResponse {
  ok: boolean;
  error?: string;
  readerActive?: boolean;
  speech?: SpeechStateSnapshot;
}
