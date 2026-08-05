# AGENTS.md

## Repo Shape
- This repo is an unpacked Chrome extension, not a Node/package-managed project. There is no `package.json`, lockfile, build step, lint config, test runner, or CI workflow in the repo root.
- The runtime files are `manifest.json`, `site-registry.js`, `keyword-patterns.js`, `card-filter-constants.js`, `shared/highlighter-core.js`, `pages/linkedin-jobs.js`, `pages/linkedin-job-items.js`, `pages/getonbrd-jobs.js`, `pages/indeed-jobs.js`, and `page-bootstrap.js`.
- `manifest.json` is MV3 and injects those scripts only on `https://www.linkedin.com/jobs/*`, `https://www.getonbrd.com/jobs/*`, and `https://www.indeed.com/*` at `document_idle`.

## Behavior That Matters
- There is no background/service worker, popup, options page, or framework layer to update.
- `page-bootstrap.js` activates every page module whose registry entry matches the current URL (held in a Map of active controllers, keyed by page id), so multiple modules can run on the same URL. Keep site routing additive so new pages can be added with a new registry entry and page module.
- DOM responsibilities on `https://www.linkedin.com/jobs/*` are split across two modules: `pages/linkedin-jobs.js` (text highlighting) and `pages/linkedin-job-items.js` (card hiding + indicator icons). Both may overlap on the same URL.
- The `linkedin-job-items` module watches the root `main#workspace` and also watches `document.documentElement` so it can reattach when LinkedIn swaps the workspace during SPA navigation. Preserve both observer roles when changing that scan logic.
- LinkedIn job items are discovered with `div[role="button"][componentKey^="job-card-component-ref-"]` (e.g. `job-card-component-ref-4449084804`). Hide state and indicator icons are applied directly to that item `div`; there is no ancestor `LI` hop.
- LinkedIn item hidden state is managed by the `data-linkedin-job-item-hidden` attribute plus one injected `<style>` tag (`linkedin-job-item-hider-style`). Prefer keeping that attribute-driven hide/unhide flow instead of ad hoc inline style changes.
- LinkedIn item match logic checks configured filter patterns and blacklist entries against metadata nodes first (`.job-card-container__metadata-wrapper li, .artdeco-entity-lockup__caption li`) and falls back to the full item `div` text. `LinkedInCardHiderConstants` configures the viewed/check and applied/eye indicator icons.
- `shared/highlighter-core.js` watches the active page root selector, scans descendant nodes matching the configured paragraph selector (for LinkedIn that is `[id^=JobDetails_AboutTheJob_]` under `main#workspace`), builds text `Range`s for keyword matches, and registers them through `CSS.highlights` using the CSS Custom Highlight API. It also swaps palettes for dark mode.
- `pages/getonbrd-jobs.js` only applies keyword highlighting within `.main-container`; LinkedIn job-item hiding and indicator icons do not run there.
- `pages/indeed-jobs.js` only applies keyword highlighting within `div.jobsearch-BodyContainer`; LinkedIn job-item hiding and indicator icons do not run there.
- Keyword regex lists live in `keyword-patterns.js` as case-insensitive positive, negative, orange, and purple patterns exposed through `globalThis.LinkedInKeywordHighlighterPatterns`.

## Verification
- There is no automated verification in this repo. Do not invent `npm test` or similar commands.
- Real verification is manual in Chrome:
  1. Open `chrome://extensions`
  2. Enable Developer mode
  3. Reload this unpacked extension
  4. Test on `https://www.linkedin.com/jobs/*` and confirm matching job items hide, non-matching items stay visible, configured indicator icons appear, configured positive/negative/orange/purple words in the `[id^=JobDetails_AboutTheJob_]` sections under `main#workspace` are highlighted, and navigation/DOM updates still rescan correctly
  5. Test on `https://www.getonbrd.com/jobs/*` and confirm the keyword highlights apply inside `.main-container` without LinkedIn card hiding logic running
  6. Test on `https://www.indeed.com/*` and confirm the keyword highlights apply inside `div.jobsearch-BodyContainer` without LinkedIn card hiding logic running
- After editing `manifest.json` or any runtime content script file, Chrome will continue using the old content script until the unpacked extension is reloaded.
