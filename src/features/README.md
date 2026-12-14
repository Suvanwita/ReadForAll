# ReadForAll Feature Architecture

ReadForAll separates each accessibility capability into an isolated, testable module so multiple Social Winter of Code (SWOC) contributors can work independently with minimal merge conflicts.

## Module Boundaries

| Module | Entry Point | Responsibility |
| --- | --- | --- |
| **Typography Engine** | `src/content/typography.ts` | Applies CSS custom properties and scoped rules to readable prose while explicitly excluding navigation, buttons, inputs, code editors, and icons. |
| **Reading Ruler** | `src/content/reading-ruler.ts` | Mounts a pointer-transparent (`pointer-events: none`) Shadow DOM horizontal strip with mouse tracking, `Alt + ↑/↓` keyboard movement, and full listener cleanup. |
| **Text-to-Speech** | `src/speech/speech-engine.ts` | Wraps browser-native `window.speechSynthesis` with chunked playback, voice/rate selection, and a single-session concurrency guard. |
| **Reader Mode** | `src/content/reader-mode.ts` + `src/reader/` | Extracts article content via `@mozilla/readability` on a cloned document, sanitizes HTML with `DOMPurify`, and renders an isolated Shadow DOM reading view. |
| **Settings** | `src/settings/defaults.ts` + `src/settings/settings.ts` | Defines bounded defaults, validation/normalization, and `chrome.storage.sync` persistence (with `local` and `localStorage` fallbacks). |
| **Popup UI** | `src/popup/App.tsx` + `src/popup/components/` | React + Tailwind popup interface with live reading preview, immediate storage sync, and active-tab command dispatch. |

## Adding a New Feature

1. Add any new preference fields and safe bounds to `src/types/settings.ts` and `src/settings/defaults.ts`.
2. Update `normalizeSettings` in `src/settings/settings.ts` so invalid values degrade safely.
3. Implement the isolated DOM or browser logic in its own module under `src/content/` (or `src/speech/`) with a clean `apply`/`update` and `reset`/`disable` lifecycle.
4. Wire the feature into `src/content/index.ts` and expose a typed message in `src/types/messages.ts` if the popup needs to trigger actions.
5. Add a focused UI section under `src/popup/components/` and unit tests under `tests/`.
