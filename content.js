const CARD_SELECTOR = ".job-card-container--clickable";
const LOCATION_PATTERN = /Brazil\s*\(Remote\)/i;
const HIDE_ATTRIBUTE = "data-linkedin-card-hider-hidden";
const STYLE_ID = "linkedin-card-hider-style";

let observedMain = null;
let mainObserver = null;
let scanScheduled = false;

function ensureHideStyle() {
   if (document.getElementById(STYLE_ID)) {
      return;
   }

   const style = document.createElement("style");
   style.id = STYLE_ID;
   style.textContent = `[${HIDE_ATTRIBUTE}="true"] { display: none !important; }`;
   document.documentElement.append(style);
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
      const shouldHide =
         metadataTexts.some((text) => LOCATION_PATTERN.test(text)) ||
         LOCATION_PATTERN.test(fallbackText);

      if (shouldHide) {
         listItem.setAttribute(HIDE_ATTRIBUTE, "true");
         continue;
      }

      listItem.removeAttribute(HIDE_ATTRIBUTE);
   }

   for (const listItem of root.querySelectorAll(
      `li[${HIDE_ATTRIBUTE}="true"]`,
   )) {
      if (!processedItems.has(listItem)) {
         listItem.removeAttribute(HIDE_ATTRIBUTE);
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
