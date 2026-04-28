# LinkedIn Brazil Remote Card Hider

Chrome extension that watches LinkedIn and both hides matching job cards and highlights configured keywords inside paragraph content.

## What it does

- runs only on `https://linkedin.com/*` and `https://www.linkedin.com/*`
- watches the current `main` element for DOM updates
- hides the `li` reached from `.job-card-container--clickable.parentElement.parentElement`
- only hides cards whose text includes `Brazil (Remote)`
- watches `main#main` paragraph content and highlights positive, negative, orange, and purple keyword matches with the CSS Custom Highlight API

## Load it in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this folder
