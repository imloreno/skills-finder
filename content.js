const CARD_SELECTOR = ".job-card-container--clickable";
const HIDE_ATTRIBUTE = "data-linkedin-card-hider-hidden";
const HIDE_STYLE_ID = "linkedin-card-hider-style";
const INDICATOR_STYLE_ID = "linkedin-card-indicator-style";
const INDICATOR_ATTRIBUTE = "data-linkedin-card-hider-indicator";
const INDICATOR_ICON_ATTRIBUTE = "data-linkedin-card-hider-indicator-icon";
const {
  filterPatterns: FILTER_PATTERNS = [],
  blacklist = [],
  viewedCardIndicators = [],
} = globalThis.LinkedInCardHiderConstants || {};

let observedMain = null;
let mainObserver = null;
let scanScheduled = false;

function ensureHideStyle() {
  if (!document.getElementById(HIDE_STYLE_ID)) {
    const style = document.createElement("style");
    style.id = HIDE_STYLE_ID;
    style.textContent = `[${HIDE_ATTRIBUTE}="true"] { display: none !important; }`;
    document.documentElement.append(style);
  }

  if (!document.getElementById(INDICATOR_STYLE_ID)) {
    const style = document.createElement("style");
    style.id = INDICATOR_STYLE_ID;
    style.textContent = `[${INDICATOR_ATTRIBUTE}="true"] { position: relative !important; }\n[${INDICATOR_ICON_ATTRIBUTE}="true"] { position: absolute; top: 50%; right: 20px; transform: translateY(-50%); width: 20px; height: 20px; pointer-events: none; z-index: 1; opacity: 0.5; }\nhtml[data-color-mode="dark"] [${INDICATOR_ICON_ATTRIBUTE}="true"], html[data-color-theme="dark"] [${INDICATOR_ICON_ATTRIBUTE}="true"], html[data-theme="dark"] [${INDICATOR_ICON_ATTRIBUTE}="true"], body[data-color-mode="dark"] [${INDICATOR_ICON_ATTRIBUTE}="true"], body[data-color-theme="dark"] [${INDICATOR_ICON_ATTRIBUTE}="true"], body[data-theme="dark"] [${INDICATOR_ICON_ATTRIBUTE}="true"], html.theme--dark [${INDICATOR_ICON_ATTRIBUTE}="true"], body.theme--dark [${INDICATOR_ICON_ATTRIBUTE}="true"], html.artdeco-theme-dark [${INDICATOR_ICON_ATTRIBUTE}="true"], body.artdeco-theme-dark [${INDICATOR_ICON_ATTRIBUTE}="true"] { opacity: 0.9; filter: brightness(0) saturate(100%) invert(84%) sepia(57%) saturate(675%) hue-rotate(38deg) brightness(104%) contrast(101%); }\n@media (prefers-color-scheme: dark) { [${INDICATOR_ICON_ATTRIBUTE}="true"] { opacity: 0.9; filter: brightness(0) saturate(100%) invert(84%) sepia(57%) saturate(675%) hue-rotate(38deg) brightness(104%) contrast(101%); } }`;
    document.documentElement.append(style);
  }
}

function normalizeText(text) {
  return (text || "").replace(/\s+/g, " ").trim();
}

function getTargetListItem(card) {
  const listItem = card.parentElement?.parentElement;

  if (!(listItem instanceof HTMLElement) || listItem.tagName !== "LI") {
    return null;
  }

  return listItem;
}

function matchesAnyPattern(text, patterns) {
  return patterns.some((pattern) => {
    if (pattern instanceof RegExp) {
      return pattern.test(text);
    }

    if (typeof pattern === "string") {
      return text.includes(pattern);
    }

    return false;
  });
}

function findMatchingIndicator(texts) {
  return (
    viewedCardIndicators.find((indicator) => {
      if (
        !indicator ||
        typeof indicator.keyword !== "string" ||
        !indicator.keyword
      ) {
        return false;
      }

      return texts.some((text) => text.includes(indicator.keyword));
    }) || null
  );
}

function removeIndicator(listItem) {
  listItem.removeAttribute(INDICATOR_ATTRIBUTE);

  const existingIcon = listItem.querySelector(
    `[${INDICATOR_ICON_ATTRIBUTE}="true"]`,
  );

  if (existingIcon) {
    existingIcon.remove();
  }
}

function applyIndicator(listItem, indicator) {
  if (!indicator || typeof indicator.icon !== "string" || !indicator.icon) {
    removeIndicator(listItem);
    return;
  }

  listItem.setAttribute(INDICATOR_ATTRIBUTE, "true");

  const iconUrl = chrome.runtime.getURL(`assets/${indicator.icon}`);
  let iconElement = listItem.querySelector(
    `[${INDICATOR_ICON_ATTRIBUTE}="true"]`,
  );

  if (!(iconElement instanceof HTMLImageElement)) {
    if (iconElement) {
      iconElement.remove();
    }

    iconElement = document.createElement("img");
    iconElement.setAttribute(INDICATOR_ICON_ATTRIBUTE, "true");
    iconElement.alt = "";
    iconElement.setAttribute("aria-hidden", "true");
    listItem.append(iconElement);
  }

  iconElement.src = iconUrl;
}

function updateHiddenCards(root) {
  const processedItems = new Set();

  for (const card of root.querySelectorAll(CARD_SELECTOR)) {
    const listItem = getTargetListItem(card);

    if (!listItem) {
      continue;
    }

    processedItems.add(listItem);

    const metadataTexts = Array.from(
      listItem.querySelectorAll(
        ".job-card-container__metadata-wrapper li, .artdeco-entity-lockup__caption li",
      ),
    ).map((item) => normalizeText(item.textContent));

    const fallbackText = normalizeText(listItem.textContent);
    const searchableTexts = [...metadataTexts, fallbackText];
    const combinedPatterns = [...FILTER_PATTERNS, ...blacklist];
    const shouldHide =
      metadataTexts.some((text) => matchesAnyPattern(text, combinedPatterns)) ||
      matchesAnyPattern(fallbackText, combinedPatterns);
    const matchingIndicator = findMatchingIndicator(searchableTexts);

    if (shouldHide) {
      listItem.setAttribute(HIDE_ATTRIBUTE, "true");
      removeIndicator(listItem);
      continue;
    }

    listItem.removeAttribute(HIDE_ATTRIBUTE);

    if (matchingIndicator) {
      applyIndicator(listItem, matchingIndicator);
    } else {
      removeIndicator(listItem);
    }
  }

  for (const listItem of root.querySelectorAll(
    `li[${HIDE_ATTRIBUTE}="true"]`,
  )) {
    if (!processedItems.has(listItem)) {
      listItem.removeAttribute(HIDE_ATTRIBUTE);
    }
  }

  for (const listItem of root.querySelectorAll(
    `li[${INDICATOR_ATTRIBUTE}="true"]`,
  )) {
    if (!processedItems.has(listItem)) {
      removeIndicator(listItem);
    }
  }
}

function scheduleMainScan() {
  if (scanScheduled) {
    return;
  }

  scanScheduled = true;

  requestAnimationFrame(() => {
    scanScheduled = false;

    if (!(observedMain instanceof HTMLElement) || !observedMain.isConnected) {
      attachMainObserver(document.querySelector("main"));
      return;
    }

    updateHiddenCards(observedMain);
  });
}

function attachMainObserver(main) {
  if (observedMain === main) {
    return;
  }

  if (mainObserver) {
    mainObserver.disconnect();
    mainObserver = null;
  }

  observedMain = main instanceof HTMLElement ? main : null;

  if (!observedMain) {
    return;
  }

  updateHiddenCards(observedMain);

  mainObserver = new MutationObserver(scheduleMainScan);
  mainObserver.observe(observedMain, {
    childList: true,
    subtree: true,
    characterData: true,
  });
}

function init() {
  ensureHideStyle();
  attachMainObserver(document.querySelector("main"));

  const rootObserver = new MutationObserver(() => {
    const nextMain = document.querySelector("main");

    if (nextMain !== observedMain) {
      attachMainObserver(nextMain);
    }
  });

  rootObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

init();
