(() => {
   const KEYWORD_PATTERNS = globalThis.LinkedInKeywordHighlighterPatterns;

   if (!KEYWORD_PATTERNS) {
      return;
   }

   const MAIN_SELECTOR = "main#main";
   const PARAGRAPH_SELECTOR = "p";
   const LEGACY_HIGHLIGHT_ATTRIBUTE = "data-linkedin-keyword-highlight";
   const HIGHLIGHT_STYLE_ID = "linkedin-keyword-highlighter-style";
   const POSITIVE_HIGHLIGHT_NAME = "linkedin-keywords-positive";
   const NEGATIVE_HIGHLIGHT_NAME = "linkedin-keywords-negative";
   const ORANGE_HIGHLIGHT_NAME = "linkedin-keywords-orange";
   const PURPLE_HIGHLIGHT_NAME = "linkedin-keywords-purple";
   const DARK_THEME_MEDIA = globalThis.matchMedia?.("(prefers-color-scheme: dark)") || null;
    const OBSERVER_OPTIONS = {
       childList: true,
       subtree: true,
       characterData: true,
    };
   const SUPPORTS_CUSTOM_HIGHLIGHTS =
      typeof Highlight === "function" && !!globalThis.CSS?.highlights;

    let observedMain = null;
    let mainObserver = null;
    let scanScheduled = false;
    let themeObserver = null;

    function isDarkThemeActive() {
       const themeElements = [document.documentElement, document.body].filter(Boolean);

       for (const element of themeElements) {
          const themeValues = [
             element.getAttribute("data-color-mode"),
             element.getAttribute("data-color-theme"),
             element.getAttribute("data-theme"),
          ];

          if (themeValues.some((value) => value === "dark")) {
             return true;
          }

          if (
             element.classList.contains("theme--dark") ||
             element.classList.contains("artdeco-theme-dark")
          ) {
             return true;
          }
       }

       return !!DARK_THEME_MEDIA?.matches;
    }

    function ensureHighlightStyle() {
       let style = document.getElementById(HIGHLIGHT_STYLE_ID);

      if (!(style instanceof HTMLStyleElement)) {
          style = document.createElement("style");
          style.id = HIGHLIGHT_STYLE_ID;
          document.documentElement.append(style);
       }

       const colors = isDarkThemeActive()
          ? {
               positiveBackground: "rgba(74, 222, 128, 0.24)",
               positiveText: "#d8ffe2",
               negativeBackground: "rgba(248, 113, 113, 0.26)",
               negativeText: "#ffe1e1",
               orangeBackground: "rgba(251, 191, 36, 0.28)",
               orangeText: "#fff0c2",
               purpleBackground: "rgba(192, 132, 252, 0.28)",
               purpleText: "#f3e8ff",
            }
          : {
               positiveBackground: "rgba(46, 125, 50, 0.18)",
               positiveText: "#1b5e20",
               negativeBackground: "rgba(198, 40, 40, 0.18)",
               negativeText: "#8e0000",
               orangeBackground: "rgba(245, 124, 0, 0.2)",
               orangeText: "#a84300",
               purpleBackground: "rgba(123, 31, 162, 0.2)",
               purpleText: "#6a1b9a",
            };

       style.textContent = `
          ::highlight(${POSITIVE_HIGHLIGHT_NAME}) {
             background-color: ${colors.positiveBackground};
             color: ${colors.positiveText};
          }

          ::highlight(${NEGATIVE_HIGHLIGHT_NAME}) {
             background-color: ${colors.negativeBackground};
             color: ${colors.negativeText};
          }

          ::highlight(${ORANGE_HIGHLIGHT_NAME}) {
             background-color: ${colors.orangeBackground};
             color: ${colors.orangeText};
          }

          ::highlight(${PURPLE_HIGHLIGHT_NAME}) {
             background-color: ${colors.purpleBackground};
             color: ${colors.purpleText};
          }
       `;
    }

    function observeThemeChanges() {
       if (themeObserver) {
          return;
       }

       const refreshHighlightStyle = () => {
          ensureHighlightStyle();
       };

       themeObserver = new MutationObserver(refreshHighlightStyle);
       themeObserver.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["class", "data-color-mode", "data-color-theme", "data-theme"],
       });

       if (document.body) {
          themeObserver.observe(document.body, {
             attributes: true,
             attributeFilter: ["class", "data-color-mode", "data-color-theme", "data-theme"],
          });
       }

       DARK_THEME_MEDIA?.addEventListener?.("change", refreshHighlightStyle);
    }

   function clearManagedHighlights() {
      if (!globalThis.CSS?.highlights) {
         return;
      }

      CSS.highlights.delete(POSITIVE_HIGHLIGHT_NAME);
      CSS.highlights.delete(NEGATIVE_HIGHLIGHT_NAME);
      CSS.highlights.delete(ORANGE_HIGHLIGHT_NAME);
      CSS.highlights.delete(PURPLE_HIGHLIGHT_NAME);
   }

   function unwrapLegacyHighlights(paragraph) {
      let changed = false;

      for (const highlight of paragraph.querySelectorAll(
         `span[${LEGACY_HIGHLIGHT_ATTRIBUTE}]`,
      )) {
         changed = true;
         highlight.replaceWith(document.createTextNode(highlight.textContent || ""));
      }

      if (changed) {
         paragraph.normalize();
      }
   }

   function collectTextNodes(paragraph) {
      const textNodes = [];
      const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT, {
         acceptNode(node) {
            if (!node.textContent || !node.textContent.trim()) {
               return NodeFilter.FILTER_REJECT;
            }

            return NodeFilter.FILTER_ACCEPT;
         },
      });

      let currentNode = walker.nextNode();

      while (currentNode) {
         textNodes.push(currentNode);
         currentNode = walker.nextNode();
      }

      return textNodes;
   }

   function collectMatches(text, patterns, tone) {
      const matches = [];

      for (const pattern of patterns) {
         pattern.lastIndex = 0;

         let match = pattern.exec(text);

         while (match) {
            matches.push({
               start: match.index,
               end: match.index + match[0].length,
               tone,
            });

            match = pattern.exec(text);
         }
      }

      return matches;
   }

   function selectMatches(matches) {
      matches.sort((left, right) => {
         if (left.start !== right.start) {
            return left.start - right.start;
         }

         const leftLength = left.end - left.start;
         const rightLength = right.end - right.start;

         if (leftLength !== rightLength) {
            return rightLength - leftLength;
         }

         return left.tone.localeCompare(right.tone);
      });

      const selectedMatches = [];
      let lastEnd = -1;

      for (const match of matches) {
         if (match.start < lastEnd) {
            continue;
         }

         selectedMatches.push(match);
         lastEnd = match.end;
      }

      return selectedMatches;
   }

   function addRangesForTextNode(textNode, rangesByTone) {
      const text = textNode.textContent || "";
      const matches = selectMatches([
         ...collectMatches(
            text,
            KEYWORD_PATTERNS.POSITIVE_WORD_PATTERNS,
            "positive",
         ),
         ...collectMatches(
            text,
            KEYWORD_PATTERNS.NEGATIVE_WORD_PATTERNS,
            "negative",
         ),
         ...collectMatches(
            text,
            KEYWORD_PATTERNS.ORANGE_WORD_PATTERNS,
            "orange",
         ),
         ...collectMatches(
            text,
            KEYWORD_PATTERNS.PURPLE_WORD_PATTERNS,
            "purple",
         ),
      ]);

      if (!matches.length) {
         return;
      }

      for (const match of matches) {
         const range = new Range();
         range.setStart(textNode, match.start);
         range.setEnd(textNode, match.end);
         rangesByTone[match.tone].push(range);
      }
   }

   function updateParagraphHighlights(root) {
      if (!(root instanceof HTMLElement)) {
         clearManagedHighlights();
         return;
      }

      if (mainObserver) {
         mainObserver.disconnect();
      }

      try {
         const rangesByTone = {
            positive: [],
            negative: [],
            orange: [],
            purple: [],
         };

         for (const paragraph of root.querySelectorAll(PARAGRAPH_SELECTOR)) {
            unwrapLegacyHighlights(paragraph);

            for (const textNode of collectTextNodes(paragraph)) {
               addRangesForTextNode(textNode, rangesByTone);
            }
         }

         if (!SUPPORTS_CUSTOM_HIGHLIGHTS) {
            clearManagedHighlights();
            return;
         }

         CSS.highlights.set(
            POSITIVE_HIGHLIGHT_NAME,
            new Highlight(...rangesByTone.positive),
         );
         CSS.highlights.set(
            NEGATIVE_HIGHLIGHT_NAME,
            new Highlight(...rangesByTone.negative),
         );
         CSS.highlights.set(
            ORANGE_HIGHLIGHT_NAME,
            new Highlight(...rangesByTone.orange),
         );
         CSS.highlights.set(
            PURPLE_HIGHLIGHT_NAME,
            new Highlight(...rangesByTone.purple),
         );
      } finally {
         if (
            mainObserver &&
            observedMain === root &&
            observedMain.isConnected
         ) {
            mainObserver.observe(observedMain, {
               ...OBSERVER_OPTIONS,
            });
         }
      }
   }

   function scheduleParagraphScan() {
      if (scanScheduled) {
         return;
      }

      scanScheduled = true;

      requestAnimationFrame(() => {
         scanScheduled = false;

         if (!(observedMain instanceof HTMLElement) || !observedMain.isConnected) {
            attachMainObserver(document.querySelector(MAIN_SELECTOR));
            return;
         }

         updateParagraphHighlights(observedMain);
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
      clearManagedHighlights();

      if (!observedMain) {
         return;
      }

      mainObserver = new MutationObserver(scheduleParagraphScan);
      updateParagraphHighlights(observedMain);
   }

    function initParagraphHighlighter() {
       ensureHighlightStyle();
       observeThemeChanges();
       attachMainObserver(document.querySelector(MAIN_SELECTOR));

      const rootObserver = new MutationObserver(() => {
         const nextMain = document.querySelector(MAIN_SELECTOR);

         if (nextMain !== observedMain) {
            attachMainObserver(nextMain);
         }
      });

      rootObserver.observe(document.documentElement, {
         childList: true,
         subtree: true,
      });
   }

   initParagraphHighlighter();
})();
