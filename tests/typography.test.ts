import { describe, expect, it } from 'vitest';
import {
  buildScopedTypographyCss,
  TypographyEngine,
} from '../src/content/typography';
import { DEFAULT_SETTINGS } from '../src/settings/defaults';

describe('TypographyEngine', () => {
  it('applies CSS custom properties and attributes when enabled and cleans up on reset', () => {
    const engine = new TypographyEngine();
    engine.apply({
      ...DEFAULT_SETTINGS,
      enabled: true,
      fontFamily: 'opendyslexic',
      fontSizePx: 20,
      letterSpacingEm: 0.08,
      wordSpacingEm: 0.16,
      lineHeight: 1.9,
      paragraphSpacingEm: 1.5,
      theme: 'sepia',
    });

    const root = document.documentElement;
    expect(root.getAttribute('data-readforall-enabled')).toBe('true');
    expect(root.getAttribute('data-readforall-theme')).toBe('sepia');
    expect(root.style.getPropertyValue('--rfa-font-family')).toContain(
      'OpenDyslexic',
    );
    expect(root.style.getPropertyValue('--rfa-font-size')).toBe('20px');
    expect(root.style.getPropertyValue('--rfa-letter-spacing')).toBe('0.08em');
    expect(root.style.getPropertyValue('--rfa-word-spacing')).toBe('0.16em');
    expect(root.style.getPropertyValue('--rfa-line-height')).toBe('1.9');
    expect(root.style.getPropertyValue('--rfa-paragraph-spacing')).toBe(
      '1.5em',
    );
    expect(document.getElementById('readforall-typography-style')).not.toBeNull();

    engine.reset();
    expect(root.getAttribute('data-readforall-enabled')).toBeNull();
    expect(root.getAttribute('data-readforall-theme')).toBeNull();
    expect(root.style.getPropertyValue('--rfa-font-size')).toBe('');
    expect(document.getElementById('readforall-typography-style')).toBeNull();
  });

  it('excludes navigation, buttons, inputs, code editors, and icons from overrides', () => {
    const css = buildScopedTypographyCss();
    for (const excluded of [
      'nav',
      'button',
      'input',
      'textarea',
      'select',
      'code',
      'pre',
      '.monaco-editor',
      '.CodeMirror',
      '[role="navigation"]',
      '[contenteditable="true"]',
    ]) {
      expect(css).toContain(excluded);
    }
  });
});
