import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeechEngine, splitTextIntoChunks } from '../src/speech/speech-engine';

describe('SpeechEngine', () => {
  const originalSpeechSynthesis = window.speechSynthesis;
  const originalUtterance = globalThis.SpeechSynthesisUtterance;

  afterEach(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: originalSpeechSynthesis,
      writable: true,
      configurable: true,
    });
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      value: originalUtterance,
      writable: true,
      configurable: true,
    });
  });

  function installMockSpeech() {
    const utterances: Array<{
      text: string;
      rate: number;
      voice: unknown;
      onend: (() => void) | null;
      onerror: ((e: { error: string }) => void) | null;
    }> = [];

    class MockUtterance {
      text: string;
      rate = 1;
      voice: unknown = null;
      onend: (() => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    const synth = {
      speak: vi.fn((u) => utterances.push(u)),
      cancel: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      getVoices: vi.fn(() => [
        {
          voiceURI: 'voice-en',
          name: 'English Test',
          lang: 'en-US',
          localService: true,
        },
      ]),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };

    Object.defineProperty(window, 'speechSynthesis', {
      value: synth,
      writable: true,
      configurable: true,
    });
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      value: MockUtterance,
      writable: true,
      configurable: true,
    });

    return { synth, utterances };
  }

  it('splits long text into bounded sentence/word chunks', () => {
    const longText =
      'First sentence is clear. ' + 'word '.repeat(70) + 'Final sentence.';
    const chunks = splitTextIntoChunks(longText);
    expect(chunks.length).toBeGreaterThan(2);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(220);
    }
  });

  it('handles play, pause, resume, stop, and single-session cancellation', () => {
    const { synth, utterances } = installMockSpeech();
    const engine = new SpeechEngine('voice-en', 1.2);

    const playing = engine.speak('Hello world. Second sentence.', 'article');
    expect(playing.status).toBe('playing');
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    expect(utterances[0].rate).toBe(1.2);

    const paused = engine.pause();
    expect(paused.status).toBe('paused');
    expect(synth.pause).toHaveBeenCalledTimes(1);

    const resumed = engine.resume();
    expect(resumed.status).toBe('playing');
    expect(synth.resume).toHaveBeenCalledTimes(1);

    // Starting a new speech session cancels prior session and ignores stale onend.
    const firstUtterance = utterances[0];
    engine.speak('New session text.', 'selection');
    expect(synth.cancel).toHaveBeenCalledTimes(2);
    firstUtterance.onend?.();
    expect(engine.getSnapshot().source).toBe('selection');

    const stopped = engine.stop();
    expect(stopped.status).toBe('idle');
    engine.destroy();
  });

  it('degrades gracefully when speechSynthesis is unavailable', () => {
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      value: undefined,
      writable: true,
      configurable: true,
    });

    const engine = new SpeechEngine();
    expect(engine.getSnapshot().status).toBe('unsupported');
    const result = engine.speak('Hello', 'article');
    expect(result.status).toBe('unsupported');
  });
});
