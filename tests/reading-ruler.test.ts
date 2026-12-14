import { describe, expect, it, vi } from 'vitest';
import { ReadingRulerController } from '../src/content/reading-ruler';

describe('ReadingRulerController', () => {
  it('mounts isolated Shadow DOM strip with pointer-events none and cleans up on disable', () => {
    const controller = new ReadingRulerController();
    controller.update(true, {
      enabled: true,
      heightPx: 52,
      opacity: 0.4,
      backgroundColor: '#BAE6FD',
    });

    const host = document.getElementById('readforall-ruler-host');
    expect(host).not.toBeNull();
    expect(host?.style.pointerEvents).toBe('none');
    expect(host?.style.zIndex).toBe('2147483646');

    const strip = host?.shadowRoot?.querySelector(
      '.rfa-ruler-strip',
    ) as HTMLDivElement | null;
    expect(strip).not.toBeNull();
    expect(strip?.style.height).toBe('52px');
    expect(strip?.style.opacity).toBe('0.4');
    expect(strip?.style.pointerEvents).toBe(''); // defined in Shadow DOM stylesheet

    // Pointer tracking
    window.dispatchEvent(new MouseEvent('mousemove', { clientY: 200 }));
    expect(controller.getCurrentY()).toBe(174); // 200 - 52/2

    // Keyboard movement via Alt+ArrowDown
    const initialY = controller.getCurrentY();
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true }),
    );
    expect(controller.getCurrentY()).toBe(initialY + 24);

    // Disable cleans up DOM and listeners
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    controller.update(true, {
      enabled: false,
      heightPx: 52,
      opacity: 0.4,
      backgroundColor: '#BAE6FD',
    });

    expect(controller.isEnabled()).toBe(false);
    expect(document.getElementById('readforall-ruler-host')).toBeNull();
    expect(removeSpy).toHaveBeenCalledWith('mousemove', expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function));
  });
});
