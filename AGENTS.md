# AGENTS.md

## Repo Shape
- This repo is an unpacked Chrome extension, not a Node/package-managed project. There is no `package.json`, lockfile, build step, lint config, test runner, or CI workflow in the repo root.
- The runtime files are `manifest.json`, `content.js`, `keyword-patterns.js`, and `paragraph-highlighter.js`.
- `manifest.json` is MV3 and injects all three content scripts only on `https://linkedin.com/*` and `https://www.linkedin.com/*` at `document_idle`.

## Behavior That Matters
- There is no background/service worker, popup, options page, or framework layer to update.
- The script watches the current `<main>` and also watches `document.documentElement` so it can reattach when LinkedIn swaps out `<main>` during SPA navigation. Preserve both observer roles when changing scan logic.
- Job cards are discovered with `.job-card-container--clickable`, but the element that gets hidden is the ancestor `LI` at `card.parentElement?.parentElement`. `getTargetListItem()` intentionally no-ops if that shape is not present.
- Hidden state is managed by the `data-linkedin-card-hider-hidden` attribute plus one injected `<style>` tag (`linkedin-card-hider-style`). Prefer keeping that attribute-driven hide/unhide flow instead of ad hoc inline style changes.
- Match logic currently checks `/Brazil\s*\(Remote\)/i` against metadata nodes first (`.job-card-container__metadata-wrapper li, .artdeco-entity-lockup__caption li`) and falls back to the full `LI` text.
- `paragraph-highlighter.js` separately watches `main#main`, scans descendant `<p>` tags, builds text `Range`s for keyword matches, and registers them through `CSS.highlights` using the CSS Custom Highlight API. It only unwraps legacy `span[data-linkedin-keyword-highlight]` markup left by the old implementation.
- Keyword regex lists live in `keyword-patterns.js` as case-insensitive positive, negative, orange, and purple patterns exposed through `globalThis.LinkedInKeywordHighlighterPatterns`.

## Verification
- There is no automated verification in this repo. Do not invent `npm test` or similar commands.
- Real verification is manual in Chrome:
  1. Open `chrome://extensions`
  2. Enable Developer mode
  3. Reload this unpacked extension
  4. Test on a LinkedIn page and confirm matching cards hide, non-matching cards stay visible, configured positive/negative/orange/purple words in `main#main p` text are highlighted, and navigation/DOM updates still rescan correctly
- After editing `manifest.json`, `content.js`, `keyword-patterns.js`, or `paragraph-highlighter.js`, Chrome will continue using the old content script until the unpacked extension is reloaded.
