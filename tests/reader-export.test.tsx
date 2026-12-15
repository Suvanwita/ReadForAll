import React, { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import readerExportFeature, {
  buildArticleMarkdown,
  buildArticlePlainText,
  buildPrintDocumentHtml,
  htmlToMarkdown,
  htmlToPlainText,
  slugifyFilename,
} from '../src/features/reader-export';
import { getRegisteredFeatures } from '../src/features/registry';
import { DEFAULT_SETTINGS } from '../src/settings/defaults';
import type { ExtractedArticle } from '../src/types/reader';

const sampleArticle: ExtractedArticle = {
  title: 'Accessible Web Typography: A Guide!',
  byline: 'Ada Lovelace',
  siteName: 'ReadForAll Journal',
  publishedTime: '2026-12-14',
  excerpt: 'Short summary',
  sanitizedHtml: [
    '<h2>Heading Two</h2>',
    '<p>Hello <strong>bold</strong> and <em>italic</em> <a href="https://example.com">link</a>.</p>',
    '<blockquote><p>Quoted wisdom</p></blockquote>',
    '<ul><li>First item</li><li>Second item</li></ul>',
    '<ol><li>Step one</li><li>Step two</li></ol>',
    '<pre><code>const x = 1;</code></pre>',
    '<table><thead><tr><th>Name</th><th>Value</th></tr></thead><tbody><tr><td>Alpha</td><td>42</td></tr></tbody></table>',
  ].join(''),
  textContent: 'Heading Two\nHello bold and italic link.',
  estimatedMinutes: 3,
  sourceUrl: 'https://example.com/guide',
};

describe('reader-export feature plugin', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('auto-registers in the feature registry with enabled defaultConfig', () => {
    const features = getRegisteredFeatures();
    const registered = features.find((f) => f.id === 'reader-export');
    expect(registered).toBeDefined();
    expect(registered?.defaultConfig.enabled).toBe(true);
    expect(registered?.ReaderToolbarSlot).toBeDefined();
  });

  it('sanitizes titles into safe filenames with fallback', () => {
    expect(slugifyFilename('Accessible Web Typography: A Guide!')).toBe(
      'accessible-web-typography-a-guide',
    );
    expect(slugifyFilename('  Café & Résumé — 2026  ')).toBe('cafe-resume-2026');
    expect(slugifyFilename('///!!!')).toBe('article');
    expect(slugifyFilename('', 'fallback-name')).toBe('fallback-name');
  });

  it('converts sanitized HTML into structured Markdown', () => {
    const md = htmlToMarkdown(sampleArticle.sanitizedHtml);
    expect(md).toContain('## Heading Two');
    expect(md).toContain('Hello **bold** and *italic* [link](https://example.com).');
    expect(md).toContain('> Quoted wisdom');
    expect(md).toContain('- First item\n- Second item');
    expect(md).toContain('1. Step one\n2. Step two');
    expect(md).toContain('```\nconst x = 1;\n```');
    expect(md).toContain('| Name | Value |\n| --- | --- |\n| Alpha | 42 |');

    const fullMd = buildArticleMarkdown(sampleArticle);
    expect(fullMd).toContain('# Accessible Web Typography: A Guide!');
    expect(fullMd).toContain('> Author: Ada Lovelace');
    expect(fullMd).toContain('> URL: https://example.com/guide');
  });

  it('converts sanitized HTML into clean plain text', () => {
    const txt = htmlToPlainText(sampleArticle.sanitizedHtml);
    expect(txt).toContain('Heading Two');
    expect(txt).toContain('Hello bold and italic link.');
    expect(txt).toContain('  Quoted wisdom');
    expect(txt).toContain('- First item\n- Second item');
    expect(txt).toContain('1. Step one\n2. Step two');
    expect(txt).toContain('Name\tValue\nAlpha\t42');

    const fullTxt = buildArticlePlainText(sampleArticle);
    expect(fullTxt).toContain('Accessible Web Typography: A Guide!');
    expect(fullTxt).toContain('Author: Ada Lovelace');
  });

  it('builds print HTML with escaped metadata, active typography settings, and no inline scripts', () => {
    const xssArticle: ExtractedArticle = {
      ...sampleArticle,
      title: 'Title <script>alert(1)</script>',
      byline: '<img src=x onerror=alert(1)>',
    };
    const html = buildPrintDocumentHtml(xssArticle, {
      ...DEFAULT_SETTINGS,
      fontSizePx: 22,
      lineHeight: 1.8,
    });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('font-size: 22px;');
    expect(html).toContain('line-height: 1.8;');
  });

  it('triggers clean iframe printing and .md / .txt downloads from toolbar buttons', () => {
    const ToolbarSlot = readerExportFeature.ReaderToolbarSlot!;
    const createUrlSpy = vi.fn(() => 'blob:mock-export');
    const revokeUrlSpy = vi.fn();
    globalThis.URL.createObjectURL = createUrlSpy;
    globalThis.URL.revokeObjectURL = revokeUrlSpy;

    const anchorClicks: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      anchorClicks.push(this.download);
    });

    const printSpy = vi.fn();
    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
      const el = originalCreateElement(tagName);
      if (tagName.toLowerCase() === 'iframe') {
        Object.defineProperty(el, 'contentWindow', {
          value: { focus: vi.fn(), print: printSpy },
          configurable: true,
        });
      }
      return el;
    }) as typeof document.createElement);

    render(
      <ToolbarSlot
        config={{ enabled: true }}
        article={sampleArticle}
        settings={DEFAULT_SETTINGS}
        scrollContainerRef={createRef<HTMLDivElement>()}
      />,
    );

    const printBtn = screen.getByRole('button', { name: /Print article or save as PDF/i });
    const mdBtn = screen.getByRole('button', { name: /Download article as Markdown/i });
    const txtBtn = screen.getByRole('button', { name: /Download article as Plain Text/i });

    fireEvent.click(mdBtn);
    expect(anchorClicks).toEqual(['accessible-web-typography-a-guide.md']);
    expect(revokeUrlSpy).toHaveBeenCalledWith('blob:mock-export');
    expect(screen.getByRole('status')).toHaveTextContent('Saved .md');

    fireEvent.click(txtBtn);
    expect(anchorClicks).toEqual([
      'accessible-web-typography-a-guide.md',
      'accessible-web-typography-a-guide.txt',
    ]);
    expect(screen.getByRole('status')).toHaveTextContent('Saved .txt');

    fireEvent.click(printBtn);
    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent('Print dialog opened');

    vi.advanceTimersByTime(600);
    expect(document.querySelectorAll('iframe')).toHaveLength(0);
  });

  it('disables export actions when no article is extracted', () => {
    const ToolbarSlot = readerExportFeature.ReaderToolbarSlot!;
    render(
      <ToolbarSlot
        config={{ enabled: true }}
        article={null}
        settings={DEFAULT_SETTINGS}
        scrollContainerRef={createRef<HTMLDivElement>()}
      />,
    );

    expect(screen.getByRole('button', { name: /Print article/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Download article as Markdown/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Download article as Plain Text/i })).toBeDisabled();
  });
});
