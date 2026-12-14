import type { ReadingRulerSettings } from '../types/settings';
import { isEditableElement } from '../utils/dom';

const RULER_HOST_ID = 'readforall-ruler-host';
const KEYBOARD_STEP_PX = 24;
const FINE_KEYBOARD_STEP_PX = 8;

/**
 * Pointer- and keyboard-driven horizontal reading guide isolated inside Shadow DOM.
 */
export class ReadingRulerController {
  private hostEl: HTMLDivElement | null = null;
  private stripEl: HTMLDivElement | null = null;
  private config: ReadingRulerSettings | null = null;
  private currentY = 160;
  private active = false;

  private readonly handleMouseMove = (event: MouseEvent): void => {
    if (!this.active || !this.config) return;
    this.setY(event.clientY - this.config.heightPx / 2);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (!this.active || !this.config) return;
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;

    const editable = isEditableElement(event.target);
    // Allow Alt+Arrow everywhere; allow Shift+Arrow when not typing in an input.
    const canMove = event.altKey || (event.shiftKey && !editable);
    if (!canMove) return;

    event.preventDefault();
    const step =
      event.altKey && event.shiftKey ? FINE_KEYBOARD_STEP_PX : KEYBOARD_STEP_PX;
    const delta = event.key === 'ArrowUp' ? -step : step;
    this.moveBy(delta);
  };

  private readonly handleResize = (): void => {
    if (!this.active) return;
    this.setY(this.currentY);
  };

  isEnabled(): boolean {
    return this.active;
  }

  getCurrentY(): number {
    return this.currentY;
  }

  /**
   * Synchronizes the ruler with current extension enabled state & ruler preferences.
   */
  update(enabled: boolean, config: ReadingRulerSettings): void {
    this.config = { ...config };

    if (!enabled || !config.enabled) {
      this.disable();
      return;
    }

    if (!this.active) {
      this.enable(config);
    } else {
      this.applyStyles(config);
      this.setY(this.currentY);
    }
  }

  moveBy(deltaPx: number): void {
    this.setY(this.currentY + deltaPx);
  }

  setY(nextY: number): void {
    const heightPx = this.config?.heightPx ?? 44;
    const viewportHeight =
      typeof window !== 'undefined' && window.innerHeight > 0
        ? window.innerHeight
        : 800;
    const maxY = Math.max(0, viewportHeight - heightPx);
    this.currentY = Math.min(maxY, Math.max(0, nextY));

    if (this.stripEl) {
      this.stripEl.style.transform = `translate3d(0, ${Math.round(this.currentY)}px, 0)`;
    }
  }

  private enable(config: ReadingRulerSettings): void {
    this.mountHost();
    this.active = true;
    this.applyStyles(config);
    this.setY(
      typeof window !== 'undefined' && window.innerHeight > 0
        ? Math.round(window.innerHeight / 2 - config.heightPx / 2)
        : this.currentY,
    );

    window.addEventListener('mousemove', this.handleMouseMove, {
      passive: true,
    });
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('resize', this.handleResize, { passive: true });
  }

  disable(): void {
    if (this.active) {
      window.removeEventListener('mousemove', this.handleMouseMove);
      window.removeEventListener('keydown', this.handleKeyDown);
      window.removeEventListener('resize', this.handleResize);
    }
    this.active = false;
    this.hostEl?.remove();
    document.getElementById(RULER_HOST_ID)?.remove();
    this.hostEl = null;
    this.stripEl = null;
  }

  private mountHost(): void {
    document.getElementById(RULER_HOST_ID)?.remove();

    const host = document.createElement('div');
    host.id = RULER_HOST_ID;
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = [
      'position: fixed',
      'inset: 0',
      'width: 100vw',
      'height: 100vh',
      'pointer-events: none',
      'z-index: 2147483646',
      'margin: 0',
      'padding: 0',
      'border: none',
      'background: transparent',
    ].join(';');

    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      :host {
        all: initial;
      }
      .rfa-ruler-strip {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        pointer-events: none;
        box-sizing: border-box;
        border-top: 1px solid rgba(15, 23, 42, 0.16);
        border-bottom: 1px solid rgba(15, 23, 42, 0.16);
        transition: height 120ms ease, opacity 120ms ease, background-color 120ms ease;
        will-change: transform;
      }
    `;

    const strip = document.createElement('div');
    strip.className = 'rfa-ruler-strip';
    strip.setAttribute('data-testid', 'readforall-ruler-strip');

    shadow.appendChild(style);
    shadow.appendChild(strip);

    (document.documentElement ?? document.body).appendChild(host);
    this.hostEl = host;
    this.stripEl = strip;
  }

  private applyStyles(config: ReadingRulerSettings): void {
    if (!this.stripEl) return;
    this.stripEl.style.height = `${config.heightPx}px`;
    this.stripEl.style.opacity = String(config.opacity);
    this.stripEl.style.backgroundColor = config.backgroundColor;
  }
}
