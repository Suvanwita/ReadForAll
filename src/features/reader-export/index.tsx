import React, { useEffect, useRef, useState } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { FONT_OPTIONS, THEME_PALETTES } from '../../settings/defaults';
import type { FeatureReaderContext, ReadForAllFeature } from '../../types/features';
import type { ExtractedArticle } from '../../types/reader';
import type { ReadForAllSettings } from '../../types/settings';
import { sanitizeArticleHtml } from '../../utils/sanitize';

const VOID_ELEMENTS = new Set(['br', 'hr', 'img']);
const BLOCK_ELEMENTS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'div',
  'dl',
  'figcaption',
  'figure',
  'footer',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'li',
  'main',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'table',
  'ul',
]);

/** Convert an article title into a safe download filename stem with a sensible fallback. */
export function slugifyFilename(title: string | null | undefined, fallback = 'article'): string {
  const cleaned = (title ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '');
  return cleaned || fallback;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function collapseInlineSpaces(text: string): string {
  return text.replace(/[ \t\r\n]+/g, ' ');
}

function parseHtmlContainer(html: string): HTMLElement {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  return doc.body.firstElementChild as HTMLElement;
}

function renderInlineChildren(
  node: Node,
  convertNode: (child: Node) => string,
): string {
  return Array.from(node.childNodes).map(convertNode).join('');
}

function renderTableMarkdown(table: Element, convertInline: (node: Node) => string): string {
  const rows = Array.from(table.querySelectorAll('tr')).map((tr) =>
    Array.from(tr.children)
      .filter((cell) => cell.tagName === 'TH' || cell.tagName === 'TD')
      .map((cell) =>
        collapseInlineSpaces(renderInlineChildren(cell, convertInline))
          .trim()
          .replaceAll('|', '\\|'),
      ),
  );
  const nonEmptyRows = rows.filter((row) => row.length > 0);
  if (nonEmptyRows.length === 0) return '';

  const colCount = Math.max(...nonEmptyRows.map((row) => row.length));
  const padRow = (row: string[]): string[] =>
    Array.from({ length: colCount }, (_, i) => row[i] ?? '');

  const headerRow = padRow(nonEmptyRows[0]);
  const separatorRow = Array.from({ length: colCount }, () => '---');
  const bodyRows = nonEmptyRows.slice(1).map(padRow);

  const formatLine = (cells: string[]): string => `| ${cells.join(' | ')} |`;
  return `\n\n${[formatLine(headerRow), formatLine(separatorRow), ...bodyRows.map(formatLine)].join('\n')}\n\n`;
}

function nodeToMarkdown(node: Node, listDepth = 0): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return collapseInlineSpaces(node.textContent ?? '');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  switch (tag) {
    case 'script':
    case 'style':
      return '';
    case 'br':
      return '  \n';
    case 'hr':
      return '\n\n---\n\n';
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6': {
      const level = Number(tag[1]);
      const content = collapseInlineSpaces(renderInlineChildren(el, (c) => nodeToMarkdown(c, listDepth))).trim();
      return content ? `\n\n${'#'.repeat(level)} ${content}\n\n` : '';
    }
    case 'p': {
      const content = renderInlineChildren(el, (c) => nodeToMarkdown(c, listDepth)).trim();
      return content ? `\n\n${content}\n\n` : '';
    }
    case 'strong':
    case 'b': {
      const content = renderInlineChildren(el, (c) => nodeToMarkdown(c, listDepth)).trim();
      return content ? `**${content}**` : '';
    }
    case 'em':
    case 'i': {
      const content = renderInlineChildren(el, (c) => nodeToMarkdown(c, listDepth)).trim();
      return content ? `*${content}*` : '';
    }
    case 'a': {
      const content = collapseInlineSpaces(renderInlineChildren(el, (c) => nodeToMarkdown(c, listDepth))).trim();
      const href = el.getAttribute('href')?.trim() ?? '';
      if (!content) return '';
      return href ? `[${content}](${href})` : content;
    }
    case 'code': {
      if (el.parentElement?.tagName.toLowerCase() === 'pre') {
        return el.textContent ?? '';
      }
      const code = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
      return code ? `\`${code}\`` : '';
    }
    case 'pre': {
      const code = (el.textContent ?? '').replace(/^\n+|\n+$/g, '');
      return code ? `\n\n\`\`\`\n${code}\n\`\`\`\n\n` : '';
    }
    case 'blockquote': {
      const inner = renderInlineChildren(el, (c) => nodeToMarkdown(c, listDepth)).trim();
      if (!inner) return '';
      const quoted = inner
        .replace(/\n{3,}/g, '\n\n')
        .split('\n')
        .map((line) => (line.trim() ? `> ${line}` : '>'))
        .join('\n');
      return `\n\n${quoted}\n\n`;
    }
    case 'ul':
    case 'ol': {
      const ordered = tag === 'ol';
      const items = Array.from(el.children)
        .filter((child) => child.tagName.toLowerCase() === 'li')
        .map((li, idx) => {
          const indent = '  '.repeat(listDepth);
          const marker = ordered ? `${idx + 1}. ` : '- ';
          const nested = Array.from(li.childNodes)
            .map((child) => nodeToMarkdown(child, listDepth + 1))
            .join('')
            .trim()
            .replace(/\n{3,}/g, '\n\n');
          return `${indent}${marker}${nested}`;
        });
      return items.length ? `\n\n${items.join('\n')}\n\n` : '';
    }
    case 'table':
      return renderTableMarkdown(el, (c) => nodeToMarkdown(c, listDepth));
    case 'img': {
      const alt = el.getAttribute('alt')?.trim() ?? '';
      const src = el.getAttribute('src')?.trim() ?? '';
      return src ? `![${alt}](${src})` : alt;
    }
    default: {
      const inner = renderInlineChildren(el, (c) => nodeToMarkdown(c, listDepth));
      return BLOCK_ELEMENTS.has(tag) ? `\n\n${inner.trim()}\n\n` : inner;
    }
  }
}

/** Convert sanitized article HTML into clean Markdown. */
export function htmlToMarkdown(html: string): string {
  if (!html.trim()) return '';
  const root = parseHtmlContainer(html);
  return renderInlineChildren(root, (c) => nodeToMarkdown(c, 0))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function nodeToPlainText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return collapseInlineSpaces(node.textContent ?? '');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  if (tag === 'script' || tag === 'style') return '';
  if (tag === 'br') return '\n';
  if (tag === 'hr') return '\n\n---\n\n';
  if (tag === 'pre') {
    const code = (el.textContent ?? '').replace(/^\n+|\n+$/g, '');
    return code ? `\n\n${code}\n\n` : '';
  }
  if (tag === 'ul' || tag === 'ol') {
    const ordered = tag === 'ol';
    const items = Array.from(el.children)
      .filter((child) => child.tagName.toLowerCase() === 'li')
      .map((li, idx) => {
        const prefix = ordered ? `${idx + 1}. ` : '- ';
        const content = renderInlineChildren(li, nodeToPlainText).trim();
        return `${prefix}${content}`;
      });
    return items.length ? `\n\n${items.join('\n')}\n\n` : '';
  }
  if (tag === 'table') {
    const rows = Array.from(el.querySelectorAll('tr')).map((tr) =>
      Array.from(tr.children)
        .filter((c) => c.tagName === 'TH' || c.tagName === 'TD')
        .map((c) => collapseInlineSpaces(renderInlineChildren(c, nodeToPlainText)).trim())
        .join('\t'),
    );
    return rows.length ? `\n\n${rows.join('\n')}\n\n` : '';
  }
  if (VOID_ELEMENTS.has(tag)) return '';

  const inner = renderInlineChildren(el, nodeToPlainText);
  if (tag === 'blockquote') {
    const trimmed = inner.trim();
    return trimmed
      ? `\n\n${trimmed
          .split('\n')
          .map((line) => `  ${line}`)
          .join('\n')}\n\n`
      : '';
  }
  return BLOCK_ELEMENTS.has(tag) ? `\n\n${inner.trim()}\n\n` : inner;
}

/** Convert sanitized article HTML into cleanly formatted plain text. */
export function htmlToPlainText(html: string): string {
  if (!html.trim()) return '';
  const root = parseHtmlContainer(html);
  return renderInlineChildren(root, nodeToPlainText)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildMetadataLines(article: ExtractedArticle): string[] {
  const lines: string[] = [];
  if (article.siteName) lines.push(`Source: ${article.siteName}`);
  if (article.byline) lines.push(`Author: ${article.byline}`);
  if (article.publishedTime) lines.push(`Published: ${article.publishedTime}`);
  if (article.estimatedMinutes) lines.push(`Reading time: ${article.estimatedMinutes} min`);
  if (article.sourceUrl) lines.push(`URL: ${article.sourceUrl}`);
  return lines;
}

/** Build a standalone Markdown document containing article title, metadata, and converted body. */
export function buildArticleMarkdown(article: ExtractedArticle): string {
  const lines: string[] = [`# ${article.title || 'Untitled Article'}`];
  const meta = buildMetadataLines(article);
  if (meta.length > 0) {
    lines.push('', meta.map((line) => `> ${line}`).join('\n'));
  }
  const body = htmlToMarkdown(article.sanitizedHtml);
  if (body) {
    lines.push('', body);
  } else if (article.textContent.trim()) {
    lines.push('', article.textContent.trim());
  }
  return `${lines.join('\n')}\n`;
}

/** Build a standalone plain-text document containing article title, metadata, and body. */
export function buildArticlePlainText(article: ExtractedArticle): string {
  const title = article.title || 'Untitled Article';
  const lines: string[] = [title, '='.repeat(Math.min(title.length, 60))];
  const meta = buildMetadataLines(article);
  if (meta.length > 0) {
    lines.push('', ...meta);
  }
  const body = htmlToPlainText(article.sanitizedHtml) || article.textContent.trim();
  if (body) {
    lines.push('', body);
  }
  return `${lines.join('\n')}\n`;
}

/**
 * Build an isolated HTML print document using already-sanitized article HTML,
 * escaped metadata fields, and the user's selected typography settings.
 */
export function buildPrintDocumentHtml(
  article: ExtractedArticle,
  settings: ReadForAllSettings,
): string {
  const fontMeta =
    FONT_OPTIONS[settings.fontFamily] ?? FONT_OPTIONS['atkinson-hyperlegible'];
  const palette = THEME_PALETTES[settings.theme] ?? THEME_PALETTES.light;
  const metaParts = [
    article.siteName ? `<span>${escapeHtml(article.siteName)}</span>` : '',
    article.byline ? `<span>By ${escapeHtml(article.byline)}</span>` : '',
    article.publishedTime ? `<span>${escapeHtml(article.publishedTime)}</span>` : '',
    `<span>${article.estimatedMinutes} min read</span>`,
    article.sourceUrl ? `<span>${escapeHtml(article.sourceUrl)}</span>` : '',
  ].filter(Boolean);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(article.title || 'ReadForAll Article')}</title>
  <style>
    @page { margin: 18mm; }
    body {
      margin: 0 auto;
      max-width: 68ch;
      padding: 24px;
      font-family: ${fontMeta.cssFontFamily};
      font-size: ${settings.fontSizePx}px;
      letter-spacing: ${settings.letterSpacingEm}em;
      word-spacing: ${settings.wordSpacingEm}em;
      line-height: ${settings.lineHeight};
      color: #111827;
      background: #ffffff;
    }
    h1 {
      font-size: 1.8em;
      line-height: 1.25;
      margin: 0 0 10px;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      font-size: 0.85em;
      color: #4b5563;
      padding-bottom: 14px;
      margin-bottom: 20px;
      border-bottom: 1px solid ${palette.border};
    }
    p, li, blockquote {
      margin-bottom: ${settings.paragraphSpacingEm}em;
    }
    blockquote {
      padding-left: 14px;
      border-left: 3px solid #9ca3af;
      color: #374151;
    }
    pre, code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      background: #f3f4f6;
    }
    pre {
      padding: 12px;
      border-radius: 6px;
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0;
    }
    th, td {
      border: 1px solid #d1d5db;
      padding: 6px 10px;
      text-align: left;
    }
    img {
      max-width: 100%;
      height: auto;
    }
  </style>
</head>
<body>
  <article>
    <header>
      <h1>${escapeHtml(article.title || 'Untitled Article')}</h1>
      <div class="meta">${metaParts.join('')}</div>
    </header>
    <main>${sanitizeArticleHtml(article.sanitizedHtml, article.sourceUrl)}</main>
  </article>
</body>
</html>`;
}

function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function printArticleInHiddenFrame(
  article: ExtractedArticle,
  settings: ReadForAllSettings,
): void {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  document.body.appendChild(iframe);

  const html = buildPrintDocumentHtml(article, settings);
  const frameDoc = iframe.contentDocument;
  if (frameDoc) {
    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();
  }

  try {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  } finally {
    setTimeout(() => {
      iframe.remove();
    }, 500);
  }
}

const ReaderExportToolbar: React.FC<FeatureReaderContext> = ({ article, settings }) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const showFeedback = (message: string): void => {
    setFeedback(message);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setFeedback(null);
    }, 2000);
  };

  const disabled = !article;
  const stem = slugifyFilename(article?.title);

  const handlePrint = (): void => {
    if (!article) return;
    printArticleInHiddenFrame(article, settings);
    showFeedback('Print dialog opened');
  };

  const handleDownloadMarkdown = (): void => {
    if (!article) return;
    triggerFileDownload(
      buildArticleMarkdown(article),
      `${stem}.md`,
      'text/markdown;charset=utf-8',
    );
    showFeedback('Saved .md');
  };

  const handleDownloadPlainText = (): void => {
    if (!article) return;
    triggerFileDownload(
      buildArticlePlainText(article),
      `${stem}.txt`,
      'text/plain;charset=utf-8',
    );
    showFeedback('Saved .txt');
  };

  return (
    <div className="rfa-toolbar-group" aria-label="Export article actions">
      <button
        type="button"
        className="rfa-btn"
        onClick={handlePrint}
        disabled={disabled}
        aria-label="Print article or save as PDF"
      >
        <Printer size={14} aria-hidden="true" />
        <span>Print / PDF</span>
      </button>
      <button
        type="button"
        className="rfa-btn"
        onClick={handleDownloadMarkdown}
        disabled={disabled}
        aria-label="Download article as Markdown"
      >
        <Download size={14} aria-hidden="true" />
        <span>.md</span>
      </button>
      <button
        type="button"
        className="rfa-btn"
        onClick={handleDownloadPlainText}
        disabled={disabled}
        aria-label="Download article as Plain Text"
      >
        <FileText size={14} aria-hidden="true" />
        <span>.txt</span>
      </button>
      {feedback && (
        <span className="rfa-status-pill" role="status" aria-live="polite">
          {feedback}
        </span>
      )}
    </div>
  );
};

const readerExportFeature: ReadForAllFeature = {
  id: 'reader-export',
  name: 'Quick Print & Clean Export',
  description: 'Print or download the clean Reader Mode article as PDF, Markdown, or plain text.',
  defaultConfig: {
    enabled: true,
  },
  ReaderToolbarSlot: ReaderExportToolbar,
};

export default readerExportFeature;
