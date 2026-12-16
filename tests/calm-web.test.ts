import { afterEach, describe, expect, it, vi } from 'vitest';
import calmWebFeature, {
  buildCalmWebCss,
  type CalmWebConfig,
} from '../src/features/calm-web';
import { getFeatureConfig } from '../src/features/registry';
import { DEFAULT_SETTINGS } from '../src/settings/defaults';

const baseContext = {
  settings: DEFAULT_SETTINGS,
  getArticle: () => null,
};

const activeConfig: CalmWebConfig = {
  enabled: true,
  pauseAutoplayVideos: true,
  freezeGifs: true,
};

function applyCalmWeb(config: Partial<CalmWebConfig> = {}): void {
  calmWebFeature.applyOnPage?.(
    true,
    { ...activeConfig, ...config },
    baseContext,
  );
}

function makeLoadedImage(src: string): HTMLImageElement {
  const img = document.createElement('img');
  img.setAttribute('src', src);
  Object.defineProperty(img, 'complete', { value: true, configurable: true });
  Object.defineProperty(img, 'naturalWidth', {
    value: 20,
    configurable: true,
  });
  Object.defineProperty(img, 'naturalHeight', {
    value: 10,
    configurable: true,
  });
  document.body.appendChild(img);
  return img;
}

afterEach(() => {
  calmWebFeature.cleanupOnPage?.();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('data-readforall-calm-web');
  vi.restoreAllMocks();
});

describe('Calm Web Mode plugin', () => {
  it('uses default config and normalizes saved options', () => {
    expect(calmWebFeature.id).toBe('calm-web');
    expect(calmWebFeature.name).toBe('Calm Web Mode');
    expect(calmWebFeature.defaultConfig).toEqual({
      enabled: false,
      pauseAutoplayVideos: true,
      freezeGifs: true,
    });

    const resolved = getFeatureConfig(
      {
        ...DEFAULT_SETTINGS,
        features: {
          'calm-web': {
            enabled: true,
            pauseAutoplayVideos: false,
            freezeGifs: 'yes',
          },
        },
      },
      calmWebFeature,
    );
    expect(resolved).toEqual({
      enabled: true,
      pauseAutoplayVideos: false,
      freezeGifs: true,
    });
  });

  it('injects scoped CSS that disables motion while excluding ReadForAll hosts', () => {
    applyCalmWeb();

    const style = document.getElementById('readforall-calm-web-style');
    expect(style).not.toBeNull();
    expect(document.documentElement.getAttribute('data-readforall-calm-web')).toBe(
      'true',
    );
    expect(style?.textContent).toContain('animation: none !important;');
    expect(style?.textContent).toContain('transition: none !important;');
    expect(style?.textContent).toContain('scroll-behavior: auto !important;');
    expect(style?.textContent).toContain('[id^="readforall-"]');
    expect(buildCalmWebCss()).toBe(style?.textContent);
  });

  it('pauses autoplay videos without touching regular videos', () => {
    const autoplayVideo = document.createElement('video');
    autoplayVideo.setAttribute('autoplay', '');
    const pauseSpy = vi
      .spyOn(autoplayVideo, 'pause')
      .mockImplementation(() => undefined);

    const regularVideo = document.createElement('video');
    const regularPauseSpy = vi
      .spyOn(regularVideo, 'pause')
      .mockImplementation(() => undefined);

    document.body.append(autoplayVideo, regularVideo);
    applyCalmWeb();

    expect(pauseSpy).toHaveBeenCalledTimes(1);
    expect(regularPauseSpy).not.toHaveBeenCalled();
  });

  it('freezes same-origin GIFs and restores their original attributes on cleanup', () => {
    const drawImage = vi.fn();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(
      'data:image/png;base64,enpw',
    );

    const img = makeLoadedImage('/images/banner.gif');
    img.setAttribute('srcset', '/images/banner.gif 1x');

    applyCalmWeb();

    expect(drawImage).toHaveBeenCalledTimes(1);
    expect(img.getAttribute('src')).toBe('data:image/png;base64,enpw');
    expect(img.hasAttribute('srcset')).toBe(false);

    calmWebFeature.cleanupOnPage?.();

    expect(img.getAttribute('src')).toBe('/images/banner.gif');
    expect(img.getAttribute('srcset')).toBe('/images/banner.gif 1x');
  });

  it('keeps cross-origin tainted GIFs intact and never throws', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => {
      throw new DOMException('Tainted canvas', 'SecurityError');
    });

    const img = makeLoadedImage('https://cdn.example.com/animation.gif');

    expect(() => applyCalmWeb()).not.toThrow();
    expect(img.getAttribute('src')).toBe(
      'https://cdn.example.com/animation.gif',
    );
  });

  it('removes injected styles and restores page behavior when disabled', () => {
    applyCalmWeb();
    expect(document.getElementById('readforall-calm-web-style')).not.toBeNull();

    calmWebFeature.cleanupOnPage?.();

    expect(document.getElementById('readforall-calm-web-style')).toBeNull();
    expect(document.documentElement.hasAttribute('data-readforall-calm-web')).toBe(
      false,
    );
  });

  it('restores paused videos when their option is turned off', () => {
    const video = document.createElement('video');
    video.setAttribute('autoplay', '');
    let paused = false;
    Object.defineProperty(video, 'paused', {
      get: () => paused,
      configurable: true,
    });
    const pauseSpy = vi.spyOn(video, 'pause').mockImplementation(() => {
      paused = true;
    });
    const playSpy = vi.spyOn(video, 'play').mockImplementation(() => {
      paused = false;
      return Promise.resolve();
    });
    document.body.appendChild(video);

    applyCalmWeb();
    expect(pauseSpy).toHaveBeenCalledTimes(1);
    expect(paused).toBe(true);

    applyCalmWeb({ pauseAutoplayVideos: false });
    expect(playSpy).toHaveBeenCalledTimes(1);
    expect(paused).toBe(false);
  });
});
