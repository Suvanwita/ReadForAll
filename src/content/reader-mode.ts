import { Readability } from '@mozilla/readability';
import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import readerCss from '../reader/reader.css?inline';
import { ReaderApp } from '../reader/ReaderApp';
import { saveSettings } from '../settings/settings';
import type { SpeechEngine } from '../speech/speech-engine';
import type { ExtractedArticle, SpeechStateSnapshot } from '../types/reader';
import type { ReadForAllSettings } from '../types/settings';
import { sanitizeArticleHtml } from '../utils/sanitize';
import { buildBundledFontFacesCss } from './typography';

const READER_HOST_ID = 'readforall-reader-host';

function readMetaContent(doc: Document, selectors: string[]): string | null {
  for (const selector of selectors) {
    const el = doc.querySelector(selector);
    const content = el?.getAttribute('content')?.trim();
    if (content) return content;
  }
  return null;
}

function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/**
 * Extracts and sanitizes the main article from a Document without mutating it.
 */
export function extractArticleFromDocument(
  doc: Document,
  sourceUrl: string,
): ExtractedArticle | null {
  try {
    const cloned = doc.cloneNode(true) as Document;
    const reader = new Readability(cloned);
    const parsed = reader.parse();

    if (!parsed || !parsed.content) {
      return null;
    }

    const sanitizedHtml = sanitizeArticleHtml(parsed.content, sourceUrl);
    const textContent = (parsed.textContent ?? '').replace(/\s+/g, ' ').trim();

    if (!sanitizedHtml && !textContent) {
      return null;
    }

    let hostname: string | null = null;
    try {
      hostname = new URL(sourceUrl).hostname.replace(/^www\./, '');
    } catch {
      hostname = null;
    }

    const siteName =
      parsed.siteName?.trim() ||
      readMetaContent(doc, [
        'meta[property="og:site_name"]',
        'meta[name="application-name"]',
      ]) ||
      hostname;

    const publishedTime =
      parsed.publishedTime?.trim() ||
      readMetaContent(doc, [
        'meta[property="article:published_time"]',
        'meta[name="pubdate"]',
        'meta[name="date"]',
      ]) ||
      null;

    return {
      title: parsed.title?.trim() || doc.title || 'Untitled Article',
      byline: parsed.byline?.trim() || null,
      siteName,
      publishedTime,
      excerpt: parsed.excerpt?.trim() || null,
      sanitizedHtml,
      textContent,
      estimatedMinutes: estimateReadingMinutes(textContent),
      sourceUrl,
    };
  } catch {
    return null;
  }
}

/**
 * Extracts plain text for Text-to-Speech, preferring Readability's article
 * extraction and falling back to visible document body text.
 */
export function extractReadableText(doc: Document, sourceUrl: string): string {
  const article = extractArticleFromDocument(doc, sourceUrl);
  if (article?.textContent) {
    return `${article.title}. ${article.textContent}`;
  }
  const bodyText = (doc.body?.innerText ?? doc.body?.textContent ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  return bodyText;
}

/**
 * Manages the isolated Shadow DOM Reader Mode overlay.
 */
export class ReaderModeController {
  private hostEl: HTMLDivElement | null = null;
  private reactRoot: Root | null = null;
  private active = false;
  private article: ExtractedArticle | null = null;
  private settings: ReadForAllSettings;
  private speechSnapshot: SpeechStateSnapshot;
  private previousOverflow = '';
  private unsubscribeSpeech: (() => void) | null = null;
  private readonly onSettingsChanged: (next: ReadForAllSettings) => void;
  private readonly speechEngine: SpeechEngine;

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.active) {
      event.preventDefault();
      this.close();
    }
  };

  constructor(
    initialSettings: ReadForAllSettings,
    speechEngine: SpeechEngine,
    onSettingsChanged: (next: ReadForAllSettings) => void,
  ) {
    this.settings = initialSettings;
    this.speechEngine = speechEngine;
    this.speechSnapshot = speechEngine.getSnapshot();
    this.onSettingsChanged = onSettingsChanged;
  }

  isOpen(): boolean {
    return this.active;
  }

  toggle(settings: ReadForAllSettings): boolean {
    if (this.active) {
      this.close();
      return false;
    }
    this.open(settings);
    return true;
  }

  open(settings: ReadForAllSettings): void {
    this.settings = settings;
    this.article = extractArticleFromDocument(document, window.location.href);

    if (!this.active) {
      this.mount();
    } else {
      this.render();
    }
  }

  close(): void {
    if (!this.active) return;
    this.active = false;

    window.removeEventListener('keydown', this.handleKeyDown);
    this.unsubscribeSpeech?.();
    this.unsubscribeSpeech = null;

    this.reactRoot?.unmount();
    this.reactRoot = null;
    this.hostEl?.remove();
    document.getElementById(READER_HOST_ID)?.remove();
    this.hostEl = null;

    document.documentElement.style.overflow = this.previousOverflow;
  }

  updateSettings(settings: ReadForAllSettings): void {
    this.settings = settings;
    if (this.active) {
      this.render();
    }
  }

  private mount(): void {
    document.getElementById(READER_HOST_ID)?.remove();

    this.previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const host = document.createElement('div');
    host.id = READER_HOST_ID;
    host.style.cssText = [
      'position: fixed',
      'inset: 0',
      'z-index: 2147483647',
      'margin: 0',
      'padding: 0',
      'border: none',
    ].join(';');

    const shadow = host.attachShadow({ mode: 'open' });

    const fontStyle = document.createElement('style');
    fontStyle.textContent = buildBundledFontFacesCss();

    const style = document.createElement('style');
    style.textContent = readerCss;

    const mountNode = document.createElement('div');

    shadow.appendChild(fontStyle);
    shadow.appendChild(style);
    shadow.appendChild(mountNode);

    (document.documentElement ?? document.body).appendChild(host);

    this.hostEl = host;
    this.reactRoot = createRoot(mountNode);
    this.active = true;

    window.addEventListener('keydown', this.handleKeyDown);
    this.unsubscribeSpeech = this.speechEngine.subscribe((snapshot) => {
      this.speechSnapshot = snapshot;
      if (this.active) {
        this.render();
      }
    });

    this.render();
  }

  private handleInlineSettingsUpdate = (
    partial: Partial<ReadForAllSettings>,
  ): void => {
    const merged: ReadForAllSettings = {
      ...this.settings,
      ...partial,
      ruler: { ...this.settings.ruler, ...(partial.ruler ?? {}) },
      speech: { ...this.settings.speech, ...(partial.speech ?? {}) },
      features: { ...this.settings.features, ...(partial.features ?? {}) },
    };
    this.settings = merged;
    this.onSettingsChanged(merged);
    void saveSettings(merged);
    this.render();
  };

  private handlePlayArticle = (): void => {
    const text = this.article?.textContent
      ? `${this.article.title}. ${this.article.textContent}`
      : extractReadableText(document, window.location.href);
    this.speechEngine.speak(text, 'article', {
      voiceURI: this.settings.speech.voiceURI,
      rate: this.settings.speech.rate,
    });
  };

  private handleChangeVoice = (voiceURI: string): void => {
    this.speechEngine.setOptions({ voiceURI });
    this.handleInlineSettingsUpdate({
      speech: { ...this.settings.speech, voiceURI },
    });
  };

  private handleChangeRate = (rate: number): void => {
    this.speechEngine.setOptions({ rate });
    this.handleInlineSettingsUpdate({
      speech: { ...this.settings.speech, rate },
    });
  };

  private render(): void {
    if (!this.reactRoot) return;
    this.reactRoot.render(
      React.createElement(ReaderApp, {
        article: this.article,
        settings: this.settings,
        speech: this.speechSnapshot,
        onClose: () => this.close(),
        onUpdateSettings: this.handleInlineSettingsUpdate,
        onPlayArticle: this.handlePlayArticle,
        onPauseSpeech: () => this.speechEngine.pause(),
        onResumeSpeech: () => this.speechEngine.resume(),
        onStopSpeech: () => this.speechEngine.stop(),
        onChangeVoice: this.handleChangeVoice,
        onChangeRate: this.handleChangeRate,
      }),
    );
  }
}
