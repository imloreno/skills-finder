# AGENTS.md

## Repo Shape
- This repo is an unpacked Chrome extension, not a Node/package-managed project. There is no `package.json`, lockfile, build step, lint config, test runner, or CI workflow in the repo root.
- The runtime files are `manifest.json`, `site-registry.js`, `keyword-patterns.js`, `card-filter-constants.js`, `shared/highlighter-core.js`, `pages/linkedin-jobs.js`, `pages/getonbrd-jobs.js`, `pages/indeed-jobs.js`, and `page-bootstrap.js`.
- `manifest.json` is MV3 and injects those scripts only on `https://www.linkedin.com/jobs/*`, `https://www.getonbrd.com/jobs/*`, and `https://www.indeed.com/*` at `document_idle`.

## Behavior That Matters
- There is no background/service worker, popup, options page, or framework layer to update.
- `page-bootstrap.js` activates exactly one page module based on the allowlist in `site-registry.js`. Keep site routing additive so future pages can be added with a new registry entry and page module.
- The LinkedIn page module watches the current `<main>` and also watches `document.documentElement` so it can reattach when LinkedIn swaps out `<main>` during SPA navigation. Preserve both observer roles when changing LinkedIn scan logic.
- LinkedIn job cards are discovered with `.job-card-container--clickable`, but the element that gets hidden is the ancestor `LI` at `card.parentElement?.parentElement`. `getTargetListItem()` intentionally no-ops if that shape is not present.
- LinkedIn hidden state is managed by the `data-linkedin-card-hider-hidden` attribute plus one injected `<style>` tag (`linkedin-card-hider-style`). Prefer keeping that attribute-driven hide/unhide flow instead of ad hoc inline style changes.
- LinkedIn match logic checks configured filter patterns and blacklist entries against metadata nodes first (`.job-card-container__metadata-wrapper li, .artdeco-entity-lockup__caption li`) and falls back to the full `LI` text.
- `shared/highlighter-core.js` watches the active page root selector, scans descendant `<p>` tags, builds text `Range`s for keyword matches, and registers them through `CSS.highlights` using the CSS Custom Highlight API. It also swaps palettes for dark mode.
- `pages/getonbrd-jobs.js` only applies keyword highlighting within `.main-container`; LinkedIn card hiding and indicator icons do not run there.
- `pages/indeed-jobs.js` only applies keyword highlighting within `div.jobsearch-BodyContainer`; LinkedIn card hiding and indicator icons do not run there.
- Keyword regex lists live in `keyword-patterns.js` as case-insensitive positive, negative, orange, and purple patterns exposed through `globalThis.LinkedInKeywordHighlighterPatterns`.

## Verification
- There is no automated verification in this repo. Do not invent `npm test` or similar commands.
- Real verification is manual in Chrome:
  1. Open `chrome://extensions`
  2. Enable Developer mode
  3. Reload this unpacked extension
  4. Test on `https://www.linkedin.com/jobs/*` and confirm matching cards hide, non-matching cards stay visible, configured indicator icons appear, configured positive/negative/orange/purple words in `main#main p` text are highlighted, and navigation/DOM updates still rescan correctly
  5. Test on `https://www.getonbrd.com/jobs/*` and confirm the keyword highlights apply inside `.main-container` without LinkedIn card hiding logic running
  6. Test on `https://www.indeed.com/*` and confirm the keyword highlights apply inside `div.jobsearch-BodyContainer` without LinkedIn card hiding logic running
- After editing `manifest.json` or any runtime content script file, Chrome will continue using the old content script until the unpacked extension is reloaded.
