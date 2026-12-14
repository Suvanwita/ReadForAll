# Contributing to ReadForAll

Welcome to **ReadForAll**! We are thrilled to have you contribute, especially as part of **Social Winter of Code (SWOC)** or as an independent open-source contributor.

ReadForAll is intentionally built with small, decoupled modules so you can pick up an issue, work in one focused directory, and ship accessible improvements with confidence.

---

## 1. Local Setup

```bash
git clone https://github.com/Suvanwita/ReadForAll.git
cd ReadForAll
npm install
npm test
npm run build
```

Load the generated `dist/` folder in `chrome://extensions/` (**Developer mode** -> **Load unpacked**) to test your changes on live webpages.

> Tip: Whenever you edit files under `src/`, run `npm run build` and click the reload icon on the ReadForAll card in `chrome://extensions/`.

---

## 2. Where Things Live

| Area | Path | What You'll Work On |
| --- | --- | --- |
| **Popup UI** | `src/popup/components/` | Controls, sliders, live preview, accessibility & keyboard navigation |
| **Typography Engine** | `src/content/typography.ts` | Scoped CSS variables, site-compatibility exclusions |
| **Reading Ruler** | `src/content/reading-ruler.ts` | Ruler modes (underline/focus mask), keyboard controls |
| **Text-to-Speech** | `src/speech/speech-engine.ts` | Voice filtering, sentence highlighting, playback controls |
| **Reader Mode** | `src/content/reader-mode.ts`, `src/reader/` | Readability metadata, reading-time, print/export, themes |
| **Settings & Storage** | `src/settings/` | Defaults, bounds validation, import/export profiles |
| **Tests** | `tests/` | Vitest + jsdom + React Testing Library specs |

See [src/features/README.md](src/features/README.md) for guidelines on adding brand-new reading features.

---

## 3. Beginner-Friendly SWOC Issue Ideas

- **Per-site preferences**: Remember custom settings or disabled state per hostname.
- **Bionic / anchor-bolding reading mode**: Optional toggle inside Reader Mode and Typography Engine.
- **High-contrast theme preset**: Add a WCAG AAA high-contrast theme alongside Light, Warm Sepia, and Dark.
- **Keyboard shortcut customization & help sheet**: Display active shortcuts clearly inside the popup.
- **TTS word/sentence progress indicator**: Highlight the currently spoken chunk in Reader Mode.
- **Firefox MV3 build script**: Automated manifest transformation for Firefox Add-ons (`AMO`).

---

## 4. Engineering & Accessibility Standards

1. **No external paid APIs or telemetry**: All features must run 100% locally in the browser.
2. **Respect host pages**: Never override buttons, inputs, navigation bars, code editors, or SVG icons in `typography.ts`.
3. **Sanitize untrusted HTML**: Any HTML extracted from webpages must pass through `sanitizeArticleHtml` in `src/utils/sanitize.ts`.
4. **Keyboard & Screen-Reader Friendly**: Interactive UI controls must have clear `aria-label`s, visible focus rings, and logical tab order.
5. **Clean up listeners**: Content features must remove injected DOM nodes and event listeners when disabled.

---

## 5. Pull Request Checklist

Before opening a PR, please verify:

- [ ] `npm run typecheck` passes with zero errors
- [ ] `npm test` passes with all existing and new tests green
- [ ] `npm run build` succeeds and produces a working `dist/` extension
- [ ] New UI controls are functional (no placeholder buttons)
- [ ] Changes are scoped cleanly to relevant modules with clear commit messages

Thank you for helping make the web readable for everyone!
