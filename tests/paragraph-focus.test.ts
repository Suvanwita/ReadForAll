import { afterEach, describe, expect, it, vi } from 'vitest';
import ParagraphFocus from '../src/features/paragraph-focus';

const config = {
  enabled: true,
  dimOpacity: 0.25,
};

function createParagraphs(): HTMLElement[] {
  document.body.innerHTML = `
    <main>
      <p id="first">First paragraph content.</p>
      <p id="second">Second paragraph content.</p>
      <p id="third">Third paragraph content.</p>
      <nav>
        <p id="navigation">Navigation paragraph.</p>
      </nav>
    </main>
  `;

  return [
    document.getElementById('first')!,
    document.getElementById('second')!,
    document.getElementById('third')!,
  ];
}

afterEach(() => {
  ParagraphFocus.cleanupOnPage?.();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('Paragraph Focus', () => {
  it('activates and dims surrounding paragraphs', () => {
    const paragraphs = createParagraphs();

    ParagraphFocus.applyOnPage?.(true, config, {} as never);

    expect(paragraphs[0].style.opacity).toBe('0.25');
    expect(paragraphs[1].style.opacity).toBe('0.25');
    expect(paragraphs[2].style.opacity).toBe('0.25');

    expect(
      document.getElementById('navigation')!.style.opacity,
    ).toBe('');
  });

  it('highlights the paragraph under the pointer', () => {
    const paragraphs = createParagraphs();

    ParagraphFocus.applyOnPage?.(true, config, {} as never);

    paragraphs[1].dispatchEvent(
      new MouseEvent('pointerover', { bubbles: true }),
    );

    expect(paragraphs[1].style.opacity).toBe('1');
    expect(paragraphs[0].style.opacity).toBe('0.25');
    expect(paragraphs[2].style.opacity).toBe('0.25');
  });

  it('moves focus between paragraphs using Alt+ArrowDown', () => {
    const paragraphs = createParagraphs();

    ParagraphFocus.applyOnPage?.(true, config, {} as never);

    window.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        altKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );

    expect(paragraphs[0].style.opacity).toBe('1');
  });

  it('ignores keyboard shortcuts in editable fields', () => {
    const paragraphs = createParagraphs();
    const input = document.createElement('input');
    document.body.appendChild(input);

    ParagraphFocus.applyOnPage?.(true, config, {} as never);

    expect(paragraphs[0].style.opacity).toBe('0.25');

    input.focus();

    input.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        altKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );

    expect(paragraphs[0].style.opacity).toBe('0.25');
  });

  it('restores original styles and removes event listeners on cleanup', () => {
    const paragraphs = createParagraphs();
    paragraphs[0].style.opacity = '0.7';

    const removeSpy = vi.spyOn(window, 'removeEventListener');

    ParagraphFocus.applyOnPage?.(true, config, {} as never);
    ParagraphFocus.cleanupOnPage?.();

    expect(paragraphs[0].style.opacity).toBe('0.7');
    expect(paragraphs[1].style.opacity).toBe('');
    expect(paragraphs[2].style.opacity).toBe('');

    expect(removeSpy).toHaveBeenCalledWith(
      'pointerover',
      expect.any(Function),
    );
    expect(removeSpy).toHaveBeenCalledWith(
      'focusin',
      expect.any(Function),
    );
    expect(removeSpy).toHaveBeenCalledWith(
      'keydown',
      expect.any(Function),
    );
  });

  it('normalizes dim opacity within allowed bounds', () => {
    expect(
      ParagraphFocus.normalizeConfig?.({
        enabled: true,
        dimOpacity: 2,
      }).dimOpacity,
    ).toBe(0.8);

    expect(
      ParagraphFocus.normalizeConfig?.({
        enabled: true,
        dimOpacity: 0,
      }).dimOpacity,
    ).toBe(0.1);
  });
});