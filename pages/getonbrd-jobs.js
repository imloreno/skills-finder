(() => {
  const pageModules = globalThis.JobPageModules || (globalThis.JobPageModules = {});

  pageModules["getonbrd-jobs"] = function createGetOnBrdJobsPage(page) {
    const highlighter = globalThis.JobBoardHighlighter?.createHighlighter({
      rootSelector: page?.highlightRootSelector || ".main-container",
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
