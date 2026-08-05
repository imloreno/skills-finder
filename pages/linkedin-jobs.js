(() => {
  const pageModules = globalThis.JobPageModules || (globalThis.JobPageModules = {});

  pageModules["linkedin-jobs"] = function createLinkedInJobsPage(page) {
    const highlightRootSelector = page?.highlightRootSelector || "main#workspace";
    const highlightTextSelector =
      page?.highlightTextSelector || "[id^=JobDetails_AboutTheJob_]";
    const highlightThemeMode = page?.highlightThemeMode || "auto";

    const highlighter = globalThis.JobBoardHighlighter?.createHighlighter({
      rootSelector: highlightRootSelector,
      paragraphSelector: highlightTextSelector,
      themeMode: highlightThemeMode,
    });

    highlighter?.start();

    return {
      stop() {
        highlighter?.stop();
      },
    };
  };
})();