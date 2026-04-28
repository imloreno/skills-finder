# LinkedIn Brazil Remote Card Hider

Chrome extension that watches LinkedIn's `main` area and hides job cards whose target `li` contains the text `Brazil (Remote)`.

## What it does

- runs on `https://www.linkedin.com/*`
- watches the current `main` element for DOM updates
- hides the `li` reached from `.job-card-container--clickable.parentElement.parentElement`
- only hides cards whose text includes `Brazil (Remote)`

## Load it in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select this folder
