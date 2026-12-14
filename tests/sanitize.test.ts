import { describe, expect, it } from 'vitest';
import { isSafeUrl, sanitizeArticleHtml } from '../src/utils/sanitize';

describe('HTML & URL sanitization', () => {
  it('blocks dangerous URL schemes and control-character obfuscation', () => {
    expect(isSafeUrl('https://example.com/post')).toBe(true);
    expect(isSafeUrl('mailto:team@example.org')).toBe(true);
    expect(isSafeUrl('/relative/path', 'https://example.com')).toBe(true);
    expect(isSafeUrl('#section')).toBe(true);

    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('java\tscript:alert(1)')).toBe(false);
    expect(isSafeUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
  });

  it('removes scripts, inline event handlers, iframes, and unsafe links', () => {
    const dirty = `
      <h1>Article Title</h1>
      <p onclick="alert('xss')">Safe paragraph with <a href="javascript:alert(1)">bad link</a>
      and <a href="/docs/guide">good link</a>.</p>
      <script>window.__hacked = true;</script>
      <iframe src="https://evil.example"></iframe>
      <img src="https://example.com/photo.jpg" onerror="fetch('evil')" alt="Photo" />
      <img src="javascript:alert(2)" alt="Bad Image" />
      <ul><li>Point 1</li><li>Point 2</li></ul>
    `;

    const clean = sanitizeArticleHtml(dirty, 'https://example.com/blog/post');

    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('javascript:');

    expect(clean).toContain('<h1>Article Title</h1>');
    expect(clean).toContain('href="https://example.com/docs/guide"');
    expect(clean).toContain('rel="noopener noreferrer"');
    expect(clean).toContain('src="https://example.com/photo.jpg"');
    expect(clean).toContain('<ul><li>Point 1</li><li>Point 2</li></ul>');
  });
});
