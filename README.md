# ReadForAll — Inclusive Reading Assistant

**Making the web readable for everyone.**

ReadForAll is a lightweight, privacy-respecting, open-source Chrome Manifest V3 browser extension designed to make online reading comfortable for people with dyslexia, visual fatigue, ADHD, or low-vision reading preferences. Everything runs locally in your browser with zero accounts, zero tracking, and zero paid APIs.

---

## Core Features

- **Dyslexia-Friendly Typography Engine**
  - Choose from bundled **Atkinson Hyperlegible**, bundled **OpenDyslexic**, **Arial**, or **Verdana** (all fonts work offline via extension resources under SIL OFL 1.1).
  - Customize **font size (14–32px)**, **letter spacing**, **word spacing**, **line height**, and **paragraph spacing**.
  - **Scoped CSS architecture** targets readable prose (`p`, `li`, `h1–h6`, `blockquote`, `article`) while leaving navigation bars, buttons, inputs, code editors (`.monaco-editor`, `.CodeMirror`), and icons untouched.
- **Interactive Reading Ruler**
  - Translucent horizontal focus strip isolated in Shadow DOM (`pointer-events: none`, high `z-index`).
  - Follows your mouse pointer smoothly and supports keyboard positioning (`Alt + ↑ / ↓` or `Shift + ↑ / ↓`, with `Shift + Alt + ↑ / ↓` for fine adjustment).
  - Adjustable height, opacity, and background color presets.
- **Browser-Native Text-to-Speech (TTS)**
  - Uses the standard Web Speech API (`window.speechSynthesis`) with zero external services.
  - Read either **selected text** or the **extracted article**.
  - Supports **Play, Pause, Resume, Stop**, available system voices, and adjustable playback rate (`0.6x–2.0x`), with single-session safety and long-text chunking.
- **Distraction-Free Reader Mode**
  - Extracts article title, author, publication metadata, reading time, headings, lists, links, tables, and images using `@mozilla/readability` without mutating the original page.
  - **Strict HTML sanitization** via `DOMPurify` strips scripts, iframes, inline event handlers, and unsafe URLs (`javascript:`, `data:`, `vbscript:`).
  - Includes inline typography/theme adjustments and integrated TTS controls inside an isolated Shadow DOM overlay.
- **Persistent Settings & Live Preview**
  - Instant live reading preview inside the popup reflects typography and theme changes (**Light**, **Warm Sepia**, **Dark**) in real time.
  - Preferences persist across sessions via `chrome.storage.sync` (with automatic `chrome.storage.local` fallback).

---

## Technology Stack

- **UI & Bundling**: React 19, TypeScript, Vite, Tailwind CSS, Lucide React
- **Browser Extension**: Chrome Extension Manifest V3 (`storage`, `activeTab`, `scripting`)
- **Article Extraction & Security**: `@mozilla/readability`, `dompurify`
- **Speech**: Browser-native Web Speech API (`SpeechSynthesis`)
- **Fonts**: `@fontsource/atkinson-hyperlegible` & `@fontsource/opendyslexic` (SIL OFL 1.1)
- **Testing**: Vitest, jsdom, React Testing Library

---

## Getting Started

### Prerequisites

- Node.js 20+ and npm

### Install & Build

```bash
npm install
npm run build
```

This type-checks the project (`tsc --noEmit`) and builds the complete Manifest V3 extension into `dist/`:

- `dist/manifest.json`
- `dist/popup.html` + `dist/assets/`
- `dist/content.js` (self-contained IIFE content script)
- `dist/service-worker.js` (MV3 background service worker)
- `dist/fonts/` & `dist/icons/`

### Load in Google Chrome / Chromium

1. Open `chrome://extensions/` in Chrome, Brave, Edge, or Arc.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `dist/` directory.
4. Pin **ReadForAll** to your toolbar and open any web article to try it out!

### Keyboard Shortcuts

- `Alt + Shift + R`: Toggle Distraction-Free Reader Mode
- `Alt + Shift + L`: Toggle Reading Ruler
- `Alt + ↑ / ↓`: Move Reading Ruler up/down (`Shift + Alt + ↑ / ↓` for fine steps)
- `Esc`: Close Reader Mode overlay

---

## Firefox Compatibility Notes

ReadForAll is written with standard MV3 APIs (`chrome.storage`, `chrome.runtime`, `chrome.tabs`, `chrome.scripting`) and Web Standards (`Shadow DOM`, `SpeechSynthesis`) that Firefox 109+ supports. To package for Firefox:

- Add `browser_specific_settings.gecko` (`id` and `strict_min_version`) to a Firefox manifest target, and load the built `dist/` folder via `about:debugging#/runtime/this-firefox`.

---

## Project Structure

```text
ReadForAll/
├── public/
│   ├── manifest.json          # Chrome Manifest V3 configuration
│   ├── icons/                 # Extension SVG & PNG icons (16, 32, 48, 128)
│   └── fonts/                 # Bundled OFL-1.1 WOFF2 fonts & license files
├── src/
│   ├── popup/                 # Popup UI (App, LivePreview, Typography, Theme, Assistance, Footer)
│   ├── background/            # MV3 service worker (install defaults, shortcut routing)
│   ├── content/               # Content script entrypoint, typography engine, ruler, reader host
│   ├── reader/                # Reader Mode React components & isolated Shadow DOM CSS
│   ├── speech/                # Web Speech API controller
│   ├── settings/              # Defaults, bounds, normalization & chrome.storage persistence
│   ├── features/              # Contributor module guide
│   ├── types/                 # Shared TypeScript interfaces
│   └── utils/                 # DOM helpers, DOMPurify HTML sanitizer, messaging wrapper
├── tests/                     # Vitest unit & component tests
├── CONTRIBUTING.md            # Guide for SWOC & open-source contributors
└── LICENSE                    # MIT License
```

---

## Development & Testing

```bash
# Run unit & component tests
npm test

# Run TypeScript type check
npm run typecheck

# Preview popup UI in browser during development
npm run dev
```

---

## Security Model

Extracted webpage HTML is treated as untrusted input:
- Readability runs on `document.cloneNode(true)` so the live page is never mutated.
- `src/utils/sanitize.ts` sanitizes all extracted HTML with `DOMPurify` before rendering, stripping `<script>`, `<iframe>`, `<form>`, inline `on*` event handlers, and dangerous URL protocols (`javascript:`, `data:`, `vbscript:`).
- Reader Mode and Reading Ruler render inside isolated Shadow DOM containers.

---

## License & Attributions

- Code is licensed under the [MIT License](LICENSE).
- **Atkinson Hyperlegible** (Braille Institute) and **OpenDyslexic** are bundled under the **SIL Open Font License 1.1** (see `public/fonts/LICENSE-*.txt`).
