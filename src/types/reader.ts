/**
 * Represents extracted article data produced by Mozilla Readability
 * and sanitized before rendering.
 */
export interface ExtractedArticle {
  title: string;
  byline: string | null;
  siteName: string | null;
  publishedTime: string | null;
  excerpt: string | null;
  /** Sanitized HTML string safe to render inside Reader Mode. */
  sanitizedHtml: string;
  /** Plain text representation used for reading-time estimates and TTS. */
  textContent: string;
  /** Approximate reading time in minutes (minimum 1). */
  estimatedMinutes: number;
  /** Page URL at the time of extraction. */
  sourceUrl: string;
}

/**
 * Playback lifecycle state for the Web Speech API engine.
 */
export type SpeechStatus =
  | 'idle'
  | 'playing'
  | 'paused'
  | 'unsupported'
  | 'error';

export interface SpeechVoiceInfo {
  voiceURI: string;
  name: string;
  lang: string;
  localService: boolean;
}

export interface SpeechStateSnapshot {
  status: SpeechStatus;
  source: 'selection' | 'article' | null;
  errorMessage?: string;
  activeVoiceURI: string;
  rate: number;
  voices: SpeechVoiceInfo[];
  hasSelection: boolean;
}
