(() => {
  const pageModules = globalThis.JobPageModules || (globalThis.JobPageModules = {});

  const METADATA_SELECTOR =
    ".job-card-container__metadata-wrapper li, .artdeco-entity-lockup__caption li";
  const HIDE_ATTRIBUTE = "data-linkedin-job-item-hidden";
  const HIDE_STYLE_ID = "linkedin-job-item-hider-style";
  const INDICATOR_STYLE_ID = "linkedin-job-item-indicator-style";
  const INDICATOR_ATTRIBUTE = "data-linkedin-job-item-indicator";
  const INDICATOR_ICON_ATTRIBUTE = "data-linkedin-job-item-indicator-icon";

  pageModules["linkedin-job-items"] = function createLinkedInJobItemsPage(page) {
    const {
      filterPatterns: filterPatterns = [],
      blacklist = [],
      viewedCardIndicators = [],
    } = globalThis.LinkedInCardHiderConstants || {};
    const cardRootSelector = page?.cardRootSelector || "main#workspace";
    const itemSelector =
      page?.itemSelector || 'div[role="button"][componentKey^="job-card-component-ref-"]';

    const combinedPatterns = [...filterPatterns, ...blacklist];

    let observedRoot = null;
    let rootObserver = null;
    let documentObserver = null;
    let scanScheduled = false;

    function ensureStyles() {
      if (!document.getElementById(HIDE_STYLE_ID)) {
        const style = document.createElement("style");
        style.id = HIDE_STYLE_ID;
        style.textContent = `[${HIDE_ATTRIBUTE}="true"] { display: none !important; }`;
        document.documentElement.append(style);
      }

      if (!document.getElementById(INDICATOR_STYLE_ID)) {
        const style = document.createElement("style");
        style.id = INDICATOR_STYLE_ID;
        style.textContent = `[${INDICATOR_ATTRIBUTE}="true"] { position: relative !important; }\n[${INDICATOR_ICON_ATTRIBUTE}="true"] { position: absolute; top: 55%; right: 20px; transform: translateY(-50%); width: 20px; height: 20px; pointer-events: none; z-index: 1; opacity: 0.5; }\nhtml[data-color-mode="dark"] [${INDICATOR_ICON_ATTRIBUTE}="true"], html[data-color-theme="dark"] [${INDICATOR_ICON_ATTRIBUTE}="true"], html[data-theme="dark"] [${INDICATOR_ICON_ATTRIBUTE}="true"], body[data-color-mode="dark"] [${INDICATOR_ICON_ATTRIBUTE}="true"], body[data-color-theme="dark"] [${INDICATOR_ICON_ATTRIBUTE}="true"], body[data-theme="dark"] [${INDICATOR_ICON_ATTRIBUTE}="true"], html.theme--dark [${INDICATOR_ICON_ATTRIBUTE}="true"], body.theme--dark [${INDICATOR_ICON_ATTRIBUTE}="true"], html.artdeco-theme-dark [${INDICATOR_ICON_ATTRIBUTE}="true"], body.artdeco-theme-dark [${INDICATOR_ICON_ATTRIBUTE}="true"] { opacity: 0.9; filter: brightness(0) saturate(100%) invert(84%) sepia(57%) saturate(675%) hue-rotate(38deg) brightness(104%) contrast(101%); }\n@media (prefers-color-scheme: dark) { [${INDICATOR_ICON_ATTRIBUTE}="true"] { opacity: 0.9; filter: brightness(0) saturate(100%) invert(84%) sepia(57%) saturate(675%) hue-rotate(38deg) brightness(104%) contrast(101%); } }`;
        document.documentElement.append(style);
      }
    }

    function normalizeText(text) {
      return (text || "").replace(/\s+/g, " ").trim();
    }

    function matchesAnyPattern(text, patterns) {
      return patterns.some((pattern) => {
        if (pattern instanceof RegExp) {
          pattern.lastIndex = 0;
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
            !indicator.keyword ||
            typeof indicator.icon !== "string" ||
            !indicator.icon
          ) {
            return false;
          }

          return texts.some((text) => text.includes(indicator.keyword));
        }) || null
      );
    }

    function removeIndicator(item) {
      item.removeAttribute(INDICATOR_ATTRIBUTE);

      const existingIcon = item.querySelector(`[${INDICATOR_ICON_ATTRIBUTE}="true"]`);

      if (existingIcon) {
        existingIcon.remove();
      }
    }

    function applyIndicator(item, indicator) {
      item.setAttribute(INDICATOR_ATTRIBUTE, "true");

      const iconUrl = chrome.runtime.getURL(`assets/${indicator.icon}`);
      let iconElement = item.querySelector(`[${INDICATOR_ICON_ATTRIBUTE}="true"]`);

      if (!(iconElement instanceof HTMLImageElement)) {
        if (iconElement) {
          iconElement.remove();
        }

        iconElement = document.createElement("img");
        iconElement.setAttribute(INDICATOR_ICON_ATTRIBUTE, "true");
        iconElement.alt = "";
        iconElement.setAttribute("aria-hidden", "true");
        item.append(iconElement);
      }

      iconElement.src = iconUrl;
    }

    function updateItems(root) {
      const processedItems = new Set();

      for (const item of root.querySelectorAll(itemSelector)) {
        processedItems.add(item);

        const metadataTexts = Array.from(item.querySelectorAll(METADATA_SELECTOR)).map(
          (metadata) => normalizeText(metadata.textContent),
        );
        const fallbackText = normalizeText(item.textContent);
        const searchableTexts = [...metadataTexts, fallbackText];
        const shouldHide =
          metadataTexts.some((text) => matchesAnyPattern(text, combinedPatterns)) ||
          matchesAnyPattern(fallbackText, combinedPatterns);

        if (shouldHide) {
          item.setAttribute(HIDE_ATTRIBUTE, "true");
          removeIndicator(item);
          continue;
        }

        item.removeAttribute(HIDE_ATTRIBUTE);

        const matchingIndicator = findMatchingIndicator(searchableTexts);

        if (matchingIndicator) {
          applyIndicator(item, matchingIndicator);
        } else {
          removeIndicator(item);
        }
      }

      for (const item of root.querySelectorAll(`[${HIDE_ATTRIBUTE}="true"]`)) {
        if (!processedItems.has(item)) {
          item.removeAttribute(HIDE_ATTRIBUTE);
        }
      }

      for (const item of root.querySelectorAll(`[${INDICATOR_ATTRIBUTE}="true"]`)) {
        if (!processedItems.has(item)) {
          removeIndicator(item);
        }
      }
    }

    function scheduleScan() {
      if (scanScheduled) {
        return;
      }

      scanScheduled = true;

      requestAnimationFrame(() => {
        scanScheduled = false;

        if (!(observedRoot instanceof HTMLElement) || !observedRoot.isConnected) {
          attachRootObserver(document.querySelector(cardRootSelector));
          return;
        }

        updateItems(observedRoot);
      });
    }

    function attachRootObserver(root) {
      if (observedRoot === root) {
        return;
      }

      if (rootObserver) {
        rootObserver.disconnect();
        rootObserver = null;
      }

      observedRoot = root instanceof HTMLElement ? root : null;

      if (!observedRoot) {
        return;
      }

      updateItems(observedRoot);

      rootObserver = new MutationObserver(scheduleScan);
      rootObserver.observe(observedRoot, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    function clearManagedItemState() {
      for (const item of document.querySelectorAll(`[${HIDE_ATTRIBUTE}="true"]`)) {
        item.removeAttribute(HIDE_ATTRIBUTE);
      }

      for (const item of document.querySelectorAll(`[${INDICATOR_ATTRIBUTE}="true"]`)) {
        removeIndicator(item);
      }
    }

    ensureStyles();
    attachRootObserver(document.querySelector(cardRootSelector));

    documentObserver = new MutationObserver(() => {
      const nextRoot = document.querySelector(cardRootSelector);

      if (nextRoot !== observedRoot) {
        attachRootObserver(nextRoot);
      }
    });

    documentObserver.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });

    return {
      stop() {
        scanScheduled = false;

        if (rootObserver) {
          rootObserver.disconnect();
          rootObserver = null;
        }

        if (documentObserver) {
          documentObserver.disconnect();
          documentObserver = null;
        }

        observedRoot = null;
        clearManagedItemState();
      },
    };
  };
})();
