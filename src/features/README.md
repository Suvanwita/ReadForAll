# ReadForAll Feature Architecture

ReadForAll separates core capabilities into modular engines and provides a **single-file Feature Plugin Registry** (`src/features/registry.ts`) so multiple Social Winter of Code (SWOC) contributors can build independent features without merge conflicts.

## Core Module Boundaries

| Module | Entry Point | Responsibility |
| --- | --- | --- |
| **Typography Engine** | `src/content/typography.ts` | Applies CSS custom properties and scoped rules to readable prose while explicitly excluding navigation, buttons, inputs, code editors, and icons. |
| **Reading Ruler** | `src/content/reading-ruler.ts` | Mounts a pointer-transparent (`pointer-events: none`) Shadow DOM horizontal strip with mouse tracking, `Alt + ↑/↓` keyboard movement, and full listener cleanup. |
| **Text-to-Speech** | `src/speech/speech-engine.ts` | Wraps browser-native `window.speechSynthesis` with chunked playback, voice/rate selection, and a single-session concurrency guard. |
| **Reader Mode** | `src/content/reader-mode.ts` + `src/reader/` | Extracts article content via `@mozilla/readability` on a cloned document, sanitizes HTML with `DOMPurify`, and renders an isolated Shadow DOM reading view. |
| **Settings** | `src/settings/defaults.ts` + `src/settings/settings.ts` | Defines bounded defaults, validation/normalization, and `chrome.storage.sync` persistence (with `local` and `localStorage` fallbacks). |
| **Popup UI** | `src/popup/App.tsx` + `src/popup/components/` | React + Tailwind popup interface with live reading preview, immediate storage sync, and active-tab command dispatch. |

---

## Single-File Plugin System (`src/features/<name>/index.tsx`)

`src/features/registry.ts` uses `import.meta.glob('./*/index.{ts,tsx}', { eager: true })` to auto-discover every feature plugin. You do **not** need to edit `settings.ts`, `content/index.ts`, `popup/App.tsx`, or `ReaderApp.tsx`.

Create `src/features/<your-feature>/index.tsx` and export a `ReadForAllFeature` as `default`:

```tsx
import type { ReadForAllFeature } from '../../types/features';

interface MyFeatureConfig {
  enabled: boolean;
  opacity: number;
  [key: string]: unknown;
}

const myFeature: ReadForAllFeature<MyFeatureConfig> = {
  id: 'my-feature',
  name: 'My Feature',
  description: 'Short one-line description shown in the popup.',
  defaultConfig: {
    enabled: false,
    opacity: 0.5,
  },
  normalizeConfig(raw) {
    return {
      enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : false,
      opacity:
        typeof raw?.opacity === 'number'
          ? Math.min(1, Math.max(0.1, raw.opacity))
          : 0.5,
    };
  },

  // Optional: webpage DOM/CSS lifecycle
  applyOnPage(active, config, context) {
    if (!active) {
      myFeature.cleanupOnPage?.();
      return;
    }
    // Apply webpage feature safely; exclude nav/inputs/buttons/#readforall-reader-host
  },
  cleanupOnPage() {
    // Remove injected elements, attributes, and event listeners
  },

  // Optional: custom sliders/pickers rendered inside this feature's popup card
  PopupControls({ config, onChange }) {
    return null;
  },

  // Optional: slots inside Distraction-Free Reader Mode
  ReaderToolbarSlot: undefined,
  ReaderHeaderSlot: undefined,
};

export default myFeature;
```

### Adding Unit Tests
Add a matching test file under `tests/<your-feature>.test.ts` and run `npm test`, `npm run typecheck`, and `npm run build` before opening your PR.
