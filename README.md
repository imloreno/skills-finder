# Job Board Filters

Chrome extension that enables site-specific job filtering and keyword highlighting on supported job boards.

## What it does

- runs only on the allowlisted sites in `site-registry.js`
- uses a dedicated page module per supported site
- on `https://www.linkedin.com/jobs/*`, watches the current `main` element, hides matching cards, and adds configured indicator icons
- on `https://www.getonbrd.com/jobs/*`, scans `.main-container` and applies keyword highlights only
- on `https://www.indeed.com/*`, scans `div.jobsearch-BodyContainer` and applies keyword highlights only
- keeps positive, negative, orange, and purple keyword highlights in sync with light and dark themes

## Load it in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this folder
