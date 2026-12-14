import { FONT_OPTIONS, THEME_PALETTES } from '../settings/defaults';
import type { ReadForAllSettings } from '../types/settings';
import { getExtensionResourceUrl } from '../utils/dom';

const FONTS_STYLE_ID = 'readforall-fonts-style';
const TYPOGRAPHY_STYLE_ID = 'readforall-typography-style';
const ENABLED_ATTR = 'data-readforall-enabled';
const THEME_ATTR = 'data-readforall-theme';

/**
 * Generates @font-face rules pointing to extension-bundled WOFF2 font files.
 */
export function buildBundledFontFacesCss(): string {
  const atkinson400 = getExtensionResourceUrl(
    'fonts/atkinson-hyperlegible-latin-400-normal.woff2',
  );
  const atkinson400i = getExtensionResourceUrl(
    'fonts/atkinson-hyperlegible-latin-400-italic.woff2',
  );
  const atkinson700 = getExtensionResourceUrl(
    'fonts/atkinson-hyperlegible-latin-700-normal.woff2',
  );
  const atkinson700i = getExtensionResourceUrl(
    'fonts/atkinson-hyperlegible-latin-700-italic.woff2',
  );

  const dyslexic400 = getExtensionResourceUrl(
    'fonts/opendyslexic-latin-400-normal.woff2',
  );
  const dyslexic400i = getExtensionResourceUrl(
    'fonts/opendyslexic-latin-400-italic.woff2',
  );
  const dyslexic700 = getExtensionResourceUrl(
    'fonts/opendyslexic-latin-700-normal.woff2',
  );
  const dyslexic700i = getExtensionResourceUrl(
    'fonts/opendyslexic-latin-700-italic.woff2',
  );

  return `
@font-face {
  font-family: 'Atkinson Hyperlegible';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url('${atkinson400}') format('woff2');
}
@font-face {
  font-family: 'Atkinson Hyperlegible';
  font-style: italic;
  font-weight: 400;
  font-display: swap;
  src: url('${atkinson400i}') format('woff2');
}
@font-face {
  font-family: 'Atkinson Hyperlegible';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url('${atkinson700}') format('woff2');
}
@font-face {
  font-family: 'Atkinson Hyperlegible';
  font-style: italic;
  font-weight: 700;
  font-display: swap;
  src: url('${atkinson700i}') format('woff2');
}
@font-face {
  font-family: 'OpenDyslexic';
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url('${dyslexic400}') format('woff2');
}
@font-face {
  font-family: 'OpenDyslexic';
  font-style: italic;
  font-weight: 400;
  font-display: swap;
  src: url('${dyslexic400i}') format('woff2');
}
@font-face {
  font-family: 'OpenDyslexic';
  font-style: normal;
  font-weight: 700;
  font-display: swap;
  src: url('${dyslexic700}') format('woff2');
}
@font-face {
  font-family: 'OpenDyslexic';
  font-style: italic;
  font-weight: 700;
  font-display: swap;
  src: url('${dyslexic700i}') format('woff2');
}
`.trim();
}

/**
 * Selectors excluded from typography overrides so navigation bars, buttons,
 * inputs, code editors, icons, and embedded apps remain intact.
 */
const EXCLUDED_SELECTOR = [
  'nav',
  'nav *',
  'button',
  'button *',
  'input',
  'textarea',
  'select',
  'option',
  'code',
  'code *',
  'pre',
  'pre *',
  'kbd',
  'samp',
  'svg',
  'svg *',
  'iframe',
  'canvas',
  'video',
  'audio',
  '[contenteditable="true"]',
  '[contenteditable="true"] *',
  '[role="navigation"]',
  '[role="navigation"] *',
  '[role="menubar"]',
  '[role="menubar"] *',
  '[role="toolbar"]',
  '[role="toolbar"] *',
  '[role="button"]',
  '[role="button"] *',
  '[aria-hidden="true"]',
  '[class*="icon"]',
  '[class*="material-icons"]',
  '[class*="material-symbols"]',
  '.CodeMirror',
  '.CodeMirror *',
  '.monaco-editor',
  '.monaco-editor *',
  '.ace_editor',
  '.ace_editor *',
  '#readforall-ruler-host',
  '#readforall-reader-host',
].join(', ');

/**
 * Builds scoped CSS rules driven by CSS variables on :root.
 */
export function buildScopedTypographyCss(): string {
  const sepia = THEME_PALETTES.sepia;
  const dark = THEME_PALETTES.dark;

  return `
html[${ENABLED_ATTR}="true"] :is(p, li, dd, dt, blockquote, figcaption, td, th):not(${EXCLUDED_SELECTOR}) {
  font-family: var(--rfa-font-family) !important;
  font-size: var(--rfa-font-size) !important;
  letter-spacing: var(--rfa-letter-spacing) !important;
  word-spacing: var(--rfa-word-spacing) !important;
  line-height: var(--rfa-line-height) !important;
}

html[${ENABLED_ATTR}="true"] :is(article, main):not(${EXCLUDED_SELECTOR}) {
  font-family: var(--rfa-font-family);
  letter-spacing: var(--rfa-letter-spacing);
  word-spacing: var(--rfa-word-spacing);
  line-height: var(--rfa-line-height);
}

html[${ENABLED_ATTR}="true"] :is(h1, h2, h3, h4, h5, h6):not(${EXCLUDED_SELECTOR}) {
  font-family: var(--rfa-font-family) !important;
  letter-spacing: var(--rfa-letter-spacing) !important;
  word-spacing: var(--rfa-word-spacing) !important;
}

html[${ENABLED_ATTR}="true"] h1:not(${EXCLUDED_SELECTOR}) {
  font-size: calc(var(--rfa-font-size) * 1.75) !important;
  line-height: 1.25 !important;
}

html[${ENABLED_ATTR}="true"] h2:not(${EXCLUDED_SELECTOR}) {
  font-size: calc(var(--rfa-font-size) * 1.45) !important;
  line-height: 1.3 !important;
}

html[${ENABLED_ATTR}="true"] h3:not(${EXCLUDED_SELECTOR}) {
  font-size: calc(var(--rfa-font-size) * 1.25) !important;
  line-height: 1.35 !important;
}

html[${ENABLED_ATTR}="true"] :is(h4, h5, h6):not(${EXCLUDED_SELECTOR}) {
  font-size: calc(var(--rfa-font-size) * 1.1) !important;
  line-height: 1.4 !important;
}

html[${ENABLED_ATTR}="true"] p:not(${EXCLUDED_SELECTOR}) {
  margin-bottom: var(--rfa-paragraph-spacing) !important;
}

html[${ENABLED_ATTR}="true"][${THEME_ATTR}="sepia"] body {
  background-color: ${sepia.background} !important;
  color: ${sepia.text} !important;
}

html[${ENABLED_ATTR}="true"][${THEME_ATTR}="sepia"] :is(article, main, p, li, dd, dt, blockquote, figcaption, h1, h2, h3, h4, h5, h6, td, th):not(${EXCLUDED_SELECTOR}) {
  color: ${sepia.text} !important;
}

html[${ENABLED_ATTR}="true"][${THEME_ATTR}="sepia"] :is(article, main, blockquote):not(${EXCLUDED_SELECTOR}) {
  background-color: ${sepia.surface} !important;
}

html[${ENABLED_ATTR}="true"][${THEME_ATTR}="sepia"] a:not(${EXCLUDED_SELECTOR}) {
  color: ${sepia.link} !important;
}

html[${ENABLED_ATTR}="true"][${THEME_ATTR}="dark"] body {
  background-color: ${dark.background} !important;
  color: ${dark.text} !important;
}

html[${ENABLED_ATTR}="true"][${THEME_ATTR}="dark"] :is(article, main, p, li, dd, dt, blockquote, figcaption, h1, h2, h3, h4, h5, h6, td, th):not(${EXCLUDED_SELECTOR}) {
  color: ${dark.text} !important;
}

html[${ENABLED_ATTR}="true"][${THEME_ATTR}="dark"] :is(article, main, blockquote):not(${EXCLUDED_SELECTOR}) {
  background-color: ${dark.surface} !important;
}

html[${ENABLED_ATTR}="true"][${THEME_ATTR}="dark"] a:not(${EXCLUDED_SELECTOR}) {
  color: ${dark.link} !important;
}
`.trim();
}

function ensureStyleElement(id: string, cssText: string): HTMLStyleElement {
  let styleEl = document.getElementById(id) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = id;
    styleEl.textContent = cssText;
    (document.head ?? document.documentElement).appendChild(styleEl);
  }
  return styleEl;
}

const CSS_VARS = [
  '--rfa-font-family',
  '--rfa-font-size',
  '--rfa-letter-spacing',
  '--rfa-word-spacing',
  '--rfa-line-height',
  '--rfa-paragraph-spacing',
] as const;

/**
 * Scoped typography engine that applies CSS variables and safe prose overrides
 * without disturbing buttons, inputs, navigation, code editors, or icons.
 */
export class TypographyEngine {
  apply(settings: ReadForAllSettings): void {
    const root = document.documentElement;
    if (!settings.enabled) {
      this.reset();
      return;
    }

    ensureStyleElement(FONTS_STYLE_ID, buildBundledFontFacesCss());
    ensureStyleElement(TYPOGRAPHY_STYLE_ID, buildScopedTypographyCss());

    const fontMeta =
      FONT_OPTIONS[settings.fontFamily] ??
      FONT_OPTIONS['atkinson-hyperlegible'];

    root.style.setProperty('--rfa-font-family', fontMeta.cssFontFamily);
    root.style.setProperty('--rfa-font-size', `${settings.fontSizePx}px`);
    root.style.setProperty(
      '--rfa-letter-spacing',
      `${settings.letterSpacingEm}em`,
    );
    root.style.setProperty('--rfa-word-spacing', `${settings.wordSpacingEm}em`);
    root.style.setProperty('--rfa-line-height', String(settings.lineHeight));
    root.style.setProperty(
      '--rfa-paragraph-spacing',
      `${settings.paragraphSpacingEm}em`,
    );

    root.setAttribute(ENABLED_ATTR, 'true');
    root.setAttribute(THEME_ATTR, settings.theme);
  }

  reset(): void {
    const root = document.documentElement;
    root.removeAttribute(ENABLED_ATTR);
    root.removeAttribute(THEME_ATTR);
    for (const varName of CSS_VARS) {
      root.style.removeProperty(varName);
    }
    document.getElementById(TYPOGRAPHY_STYLE_ID)?.remove();
  }
}
