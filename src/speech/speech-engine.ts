import { SETTINGS_BOUNDS } from '../settings/defaults';
import type {
  SpeechStateSnapshot,
  SpeechStatus,
  SpeechVoiceInfo,
} from '../types/reader';
import { getSelectedPageText } from '../utils/dom';

const MAX_CHUNK_CHARS = 220;

/**
 * Splits long text into natural sentence/clause chunks so Chrome's
 * SpeechSynthesis engine does not truncate lengthy articles.
 */
export function splitTextIntoChunks(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];

  const sentences = cleaned.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];

  for (const sentence of sentences) {
    if (sentence.length <= MAX_CHUNK_CHARS) {
      chunks.push(sentence);
      continue;
    }

    // Break oversized sentences cleanly at word boundaries.
    const words = sentence.split(' ');
    let current = '';
    for (const word of words) {
      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= MAX_CHUNK_CHARS) {
        current += ` ${word}`;
      } else {
        chunks.push(current);
        current = word;
      }
    }
    if (current) {
      chunks.push(current);
    }
  }

  return chunks;
}

type SpeechListener = (snapshot: SpeechStateSnapshot) => void;

/**
 * Browser-native Web Speech API controller with single-session safety,
 * chunked playback, and graceful fallback when voices are unavailable.
 */
export class SpeechEngine {
  private status: SpeechStatus = 'idle';
  private source: 'selection' | 'article' | null = null;
  private activeVoiceURI = '';
  private rate = 1.0;
  private errorMessage: string | undefined;
  private sessionCounter = 0;
  private chunks: string[] = [];
  private chunkIndex = 0;
  private readonly listeners = new Set<SpeechListener>();
  private voicesBound = false;

  private readonly handleVoicesChanged = (): void => {
    this.notify();
  };

  constructor(initialVoiceURI = '', initialRate = 1.0) {
    this.activeVoiceURI = initialVoiceURI;
    this.rate = this.clampRate(initialRate);

    if (!this.isSupported()) {
      this.status = 'unsupported';
    } else {
      this.bindVoicesListener();
    }
  }

  isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  }

  private bindVoicesListener(): void {
    if (this.voicesBound || !this.isSupported()) return;
    window.speechSynthesis.addEventListener?.(
      'voiceschanged',
      this.handleVoicesChanged,
    );
    this.voicesBound = true;
  }

  private clampRate(rate: number): number {
    if (!Number.isFinite(rate)) return 1.0;
    return Math.min(
      SETTINGS_BOUNDS.speechRate.max,
      Math.max(SETTINGS_BOUNDS.speechRate.min, Math.round(rate * 10) / 10),
    );
  }

  getVoices(): SpeechVoiceInfo[] {
    if (!this.isSupported()) return [];
    try {
      return window.speechSynthesis.getVoices().map((voice) => ({
        voiceURI: voice.voiceURI,
        name: voice.name,
        lang: voice.lang,
        localService: voice.localService,
      }));
    } catch {
      return [];
    }
  }

  getSnapshot(): SpeechStateSnapshot {
    return {
      status: this.isSupported() ? this.status : 'unsupported',
      source: this.source,
      errorMessage: this.errorMessage,
      activeVoiceURI: this.activeVoiceURI,
      rate: this.rate,
      voices: this.getVoices(),
      hasSelection:
        typeof window !== 'undefined' ? getSelectedPageText().length > 0 : false,
    };
  }

  subscribe(listener: SpeechListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const snapshot = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  setOptions(options: { voiceURI?: string; rate?: number }): void {
    if (typeof options.voiceURI === 'string') {
      this.activeVoiceURI = options.voiceURI;
    }
    if (typeof options.rate === 'number') {
      this.rate = this.clampRate(options.rate);
    }
    this.notify();
  }

  speak(
    text: string,
    source: 'selection' | 'article',
    options?: { voiceURI?: string; rate?: number },
  ): SpeechStateSnapshot {
    if (!this.isSupported()) {
      this.status = 'unsupported';
      this.errorMessage =
        'Text-to-speech is not supported in this browser environment.';
      this.notify();
      return this.getSnapshot();
    }

    if (options) {
      if (typeof options.voiceURI === 'string') {
        this.activeVoiceURI = options.voiceURI;
      }
      if (typeof options.rate === 'number') {
        this.rate = this.clampRate(options.rate);
      }
    }

    const nextChunks = splitTextIntoChunks(text);
    if (nextChunks.length === 0) {
      this.stop();
      this.status = 'error';
      this.errorMessage =
        source === 'selection'
          ? 'Select some text on the page first to read it aloud.'
          : 'No readable article text was found on this page.';
      this.notify();
      return this.getSnapshot();
    }

    // Cancel any active speech session so only one session runs at a time.
    this.sessionCounter += 1;
    const activeSession = this.sessionCounter;
    window.speechSynthesis.cancel();

    this.chunks = nextChunks;
    this.chunkIndex = 0;
    this.source = source;
    this.errorMessage = undefined;
    this.status = 'playing';
    this.notify();

    this.speakChunk(activeSession);
    return this.getSnapshot();
  }

  private speakChunk(sessionId: number): void {
    if (sessionId !== this.sessionCounter) return;
    if (this.chunkIndex >= this.chunks.length) {
      this.status = 'idle';
      this.source = null;
      this.chunks = [];
      this.chunkIndex = 0;
      this.notify();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(this.chunks[this.chunkIndex]);
    utterance.rate = this.rate;

    const voices = window.speechSynthesis.getVoices();
    if (this.activeVoiceURI && voices.length > 0) {
      const matched = voices.find((v) => v.voiceURI === this.activeVoiceURI);
      if (matched) {
        utterance.voice = matched;
      }
    }

    utterance.onend = () => {
      if (sessionId !== this.sessionCounter) return;
      this.chunkIndex += 1;
      this.speakChunk(sessionId);
    };

    utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
      if (sessionId !== this.sessionCounter) return;
      // 'interrupted' and 'canceled' happen naturally on stop/new speak.
      if (event.error === 'interrupted' || event.error === 'canceled') {
        return;
      }
      this.status = 'error';
      this.source = null;
      this.errorMessage = `Speech playback error (${event.error || 'unknown'}).`;
      this.notify();
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      this.status = 'error';
      this.source = null;
      this.errorMessage = 'Unable to start browser speech synthesis.';
      this.notify();
    }
  }

  pause(): SpeechStateSnapshot {
    if (!this.isSupported()) return this.getSnapshot();
    if (this.status === 'playing') {
      window.speechSynthesis.pause();
      this.status = 'paused';
      this.notify();
    }
    return this.getSnapshot();
  }

  resume(): SpeechStateSnapshot {
    if (!this.isSupported()) return this.getSnapshot();
    if (this.status === 'paused') {
      window.speechSynthesis.resume();
      this.status = 'playing';
      this.notify();
    }
    return this.getSnapshot();
  }

  stop(): SpeechStateSnapshot {
    this.sessionCounter += 1;
    this.chunks = [];
    this.chunkIndex = 0;
    this.source = null;
    this.errorMessage = undefined;

    if (this.isSupported()) {
      window.speechSynthesis.cancel();
      this.status = 'idle';
    } else {
      this.status = 'unsupported';
    }

    this.notify();
    return this.getSnapshot();
  }

  destroy(): void {
    this.stop();
    if (this.voicesBound && this.isSupported()) {
      window.speechSynthesis.removeEventListener?.(
        'voiceschanged',
        this.handleVoicesChanged,
      );
      this.voicesBound = false;
    }
    this.listeners.clear();
  }
}
