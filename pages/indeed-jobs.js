(() => {
  const pageModules = globalThis.JobPageModules || (globalThis.JobPageModules = {});

  pageModules["indeed-jobs"] = function createIndeedJobsPage(page) {
    const highlighter = globalThis.JobBoardHighlighter?.createHighlighter({
      rootSelector: page?.highlightRootSelector || "div.jobsearch-BodyContainer",
      paragraphSelector: page?.highlightTextSelector || "p, span, li, div",
      themeMode: page?.highlightThemeMode || "auto",
    });

    highlighter?.start();

    return {
      stop() {
        highlighter?.stop();
      },
    };
  };
})();
