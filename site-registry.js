(() => {
  const pages = Object.freeze([
    Object.freeze({
      id: "linkedin-jobs",
      matches: Object.freeze(["https://www.linkedin.com/jobs/*"]),
      highlightRootSelector: "main#workspace",
      highlightTextSelector: "[id^=JobDetails_AboutTheJob_]",
      highlightThemeMode: "auto",
    }),
    Object.freeze({
      id: "linkedin-job-items",
      matches: Object.freeze(["https://www.linkedin.com/jobs/*"]),
      cardRootSelector: "main#workspace",
      itemSelector: 'div[role="button"][componentKey^="job-card-component-ref-"]',
    }),
    Object.freeze({
      id: "getonbrd-jobs",
      matches: Object.freeze(["https://www.getonbrd.com/jobs/*"]),
      highlightRootSelector: ".main-container",
      highlightTextSelector: "p, span, li, div",
      highlightThemeMode: "auto",
    }),
    Object.freeze({
      id: "indeed-jobs",
      matches: Object.freeze(["https://www.indeed.com/*"]),
      highlightRootSelector: "div.jobsearch-BodyContainer",
      highlightTextSelector: "p, span, li, div",
      highlightThemeMode: "light",
    }),
  ]);

  const patternCache = new Map();

  function getPatternRegex(pattern) {
    if (patternCache.has(pattern)) {
      return patternCache.get(pattern);
    }

    const regex = new RegExp(
      `^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`,
    );

    patternCache.set(pattern, regex);

    return regex;
  }

  function matchesUrl(url, pattern) {
    return getPatternRegex(pattern).test(url);
  }

  function getMatchingPages(url) {
    return pages.filter((page) => page.matches.some((pattern) => matchesUrl(url, pattern)));
  }

  function getMatchingPage(url) {
    return getMatchingPages(url)[0] || null;
  }

  globalThis.JobPageModules = globalThis.JobPageModules || {};
  globalThis.JobSiteRegistry = Object.freeze({
    pages,
    allowedPatterns: Object.freeze(pages.flatMap((page) => page.matches)),
    matchesUrl,
    getMatchingPages,
    getMatchingPage,
  });
})();
