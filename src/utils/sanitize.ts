import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'br',
  'hr',
  'ul',
  'ol',
  'li',
  'dl',
  'dt',
  'dd',
  'blockquote',
  'pre',
  'code',
  'em',
  'strong',
  'b',
  'i',
  'u',
  's',
  'sub',
  'sup',
  'mark',
  'small',
  'abbr',
  'cite',
  'q',
  'time',
  'figure',
  'figcaption',
  'img',
  'picture',
  'source',
  'a',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'caption',
  'div',
  'span',
  'section',
  'article',
  'aside',
  'details',
  'summary',
];

const ALLOWED_ATTR = [
  'href',
  'title',
  'alt',
  'src',
  'srcset',
  'sizes',
  'width',
  'height',
  'loading',
  'colspan',
  'rowspan',
  'scope',
  'datetime',
  'cite',
  'lang',
  'dir',
  'target',
  'rel',
  'open',
];

const SAFE_URL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

/**
 * Validates that a URL is either relative or uses a safe protocol (http, https, mailto).
 * Blocks javascript:, data:, vbscript:, file:, etc.
 */
export function isSafeUrl(rawUrl: string, baseUrl?: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  // Reject control characters or whitespace obfuscation inside scheme (e.g. java\tscript:)
  // eslint-disable-next-line no-control-regex
  const stripped = trimmed.replace(/[\u0000-\u0020]+/g, '');
  if (/^(javascript|vbscript|data):/i.test(stripped)) {
    return false;
  }

  // Allow fragment-only links (#section)
  if (trimmed.startsWith('#')) {
    return true;
  }

  try {
    const resolved = new URL(trimmed, baseUrl || 'https://example.invalid');
    return SAFE_URL_PROTOCOLS.has(resolved.protocol);
  } catch {
    return false;
  }
}

/**
 * Sanitizes untrusted HTML extracted from third-party webpages before rendering.
 * Removes scripts, inline event handlers, embedded frames/forms, and unsafe URLs.
 */
export function sanitizeArticleHtml(
  dirtyHtml: string,
  baseUrl?: string,
): string {
  if (!dirtyHtml) return '';

  const purifier = DOMPurify(window);

  purifier.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      const href = node.getAttribute('href');
      if (!href || !isSafeUrl(href, baseUrl)) {
        node.removeAttribute('href');
        node.removeAttribute('target');
        node.removeAttribute('rel');
      } else {
        if (baseUrl && !href.startsWith('#')) {
          try {
            node.setAttribute('href', new URL(href, baseUrl).toString());
          } catch {
            // Keep original relative href if resolution fails
          }
        }
        if (!href.startsWith('#')) {
          node.setAttribute('target', '_blank');
          node.setAttribute('rel', 'noopener noreferrer');
        }
      }
    }

    if (node.tagName === 'IMG' || node.tagName === 'SOURCE') {
      const src = node.getAttribute('src');
      if (src) {
        if (!isSafeUrl(src, baseUrl)) {
          node.removeAttribute('src');
        } else if (baseUrl) {
          try {
            node.setAttribute('src', new URL(src, baseUrl).toString());
          } catch {
            // Leave relative if needed
          }
        }
      }

      const srcset = node.getAttribute('srcset');
      if (srcset) {
        const safeEntries = srcset
          .split(',')
          .map((part) => part.trim())
          .filter(Boolean)
          .map((part) => {
            const [candidateUrl, descriptor] = part.split(/\s+/, 2);
            if (!candidateUrl || !isSafeUrl(candidateUrl, baseUrl)) {
              return null;
            }
            const resolved = baseUrl
              ? new URL(candidateUrl, baseUrl).toString()
              : candidateUrl;
            return descriptor ? `${resolved} ${descriptor}` : resolved;
          })
          .filter((entry): entry is string => entry !== null);

        if (safeEntries.length > 0) {
          node.setAttribute('srcset', safeEntries.join(', '));
        } else {
          node.removeAttribute('srcset');
        }
      }
    }
  });

  try {
    return purifier.sanitize(dirtyHtml, {
      ALLOWED_TAGS,
      ALLOWED_ATTR,
      ALLOW_DATA_ATTR: false,
      ALLOW_UNKNOWN_PROTOCOLS: false,
      FORBID_TAGS: [
        'script',
        'style',
        'iframe',
        'frame',
        'frameset',
        'object',
        'embed',
        'applet',
        'form',
        'input',
        'textarea',
        'select',
        'button',
        'svg',
        'math',
        'base',
        'meta',
        'link',
      ],
    });
  } finally {
    purifier.removeAllHooks();
  }
}
