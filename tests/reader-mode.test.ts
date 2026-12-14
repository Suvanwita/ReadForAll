import { describe, expect, it, vi } from 'vitest';
import {
  extractArticleFromDocument,
  ReaderModeController,
} from '../src/content/reader-mode';
import { DEFAULT_SETTINGS } from '../src/settings/defaults';
import { SpeechEngine } from '../src/speech/speech-engine';

describe('Reader Mode extraction & overlay', () => {
  function buildSampleArticleDocument(): Document {
    const doc = document.implementation.createHTMLDocument('Accessible Web Design');
    doc.head.innerHTML = `
      <meta property="og:site_name" content="Inclusive Web Journal" />
      <meta property="article:published_time" content="2026-11-10" />
    `;
    doc.body.innerHTML = `
      <nav><a href="/">Home</a></nav>
      <main>
        <article>
          <h1>Designing Readable Experiences for Everyone</h1>
          <p class="byline">By Ada Lovelace</p>
          <p>Readable typography reduces cognitive load and improves comprehension for millions of readers across the web.</p>
          <p>Using generous line spacing, clear letter shapes, and distraction-free layouts helps readers maintain focus on long articles without visual fatigue.</p>
          <ul>
            <li>Use legible fonts like Atkinson Hyperlegible.</li>
            <li>Keep line heights spacious and predictable.</li>
          </ul>
          <script>window.__xss = true;</script>
          <p onclick="alert('xss')">Safe <a href="javascript:alert(1)">unsafe link</a> and <a href="https://example.org/guide">safe link</a>.</p>
        </article>
      </main>
    `;
    return doc;
  }

  it('extracts metadata, sanitizes untrusted HTML, and leaves original document untouched', () => {
    const doc = buildSampleArticleDocument();
    const originalBodySnapshot = doc.body.innerHTML;

    const article = extractArticleFromDocument(
      doc,
      'https://inclusive.example.org/articles/design',
    );

    expect(article).not.toBeNull();
    expect(article?.siteName).toBe('Inclusive Web Journal');
    expect(article?.publishedTime).toBe('2026-11-10');
    expect(article?.estimatedMinutes).toBeGreaterThanOrEqual(1);
    expect(article?.sanitizedHtml).not.toContain('<script');
    expect(article?.sanitizedHtml).not.toContain('onclick');
    expect(article?.sanitizedHtml).not.toContain('javascript:');
    expect(article?.sanitizedHtml).toContain('https://example.org/guide');

    // Original DOM remains completely unmodified.
    expect(doc.body.innerHTML).toBe(originalBodySnapshot);
  });

  it('mounts Shadow DOM overlay and restores overflow on close or Escape', () => {
    document.body.innerHTML = buildSampleArticleDocument().body.innerHTML;
    document.documentElement.style.overflow = 'auto';

    const speech = new SpeechEngine();
    const controller = new ReaderModeController(
      DEFAULT_SETTINGS,
      speech,
      vi.fn(),
    );

    controller.open(DEFAULT_SETTINGS);
    expect(controller.isOpen()).toBe(true);
    expect(document.getElementById('readforall-reader-host')).not.toBeNull();
    expect(document.documentElement.style.overflow).toBe('hidden');

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(controller.isOpen()).toBe(false);
    expect(document.getElementById('readforall-reader-host')).toBeNull();
    expect(document.documentElement.style.overflow).toBe('auto');

    speech.destroy();
  });
});
