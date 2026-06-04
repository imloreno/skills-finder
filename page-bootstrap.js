(() => {
  if (globalThis.JobPageBootstrapStarted) {
    return;
  }

  globalThis.JobPageBootstrapStarted = true;

  const siteRegistry = globalThis.JobSiteRegistry;
  const pageModules = globalThis.JobPageModules || {};

  if (!siteRegistry) {
    return;
  }

  let activePageId = null;
  let activeController = null;
  let lastUrl = location.href;

  function stopActivePage() {
    if (activeController?.stop) {
      activeController.stop();
    }

    activeController = null;
    activePageId = null;
  }

  function activateMatchingPage() {
    const page = siteRegistry.getMatchingPage(location.href);

    if (!page) {
      stopActivePage();
      return;
    }

    if (page.id === activePageId) {
      return;
    }

    stopActivePage();

    const createPageController = pageModules[page.id];

    if (typeof createPageController !== "function") {
      return;
    }

    const controller = createPageController(page);
    activeController = controller && typeof controller.stop === "function" ? controller : { stop() {} };
    activePageId = page.id;
  }

  function handleRouteChange() {
    const nextUrl = location.href;

    if (nextUrl === lastUrl && activePageId) {
      return;
    }

    lastUrl = nextUrl;
    activateMatchingPage();
  }

  function patchHistoryMethod(methodName) {
    const originalMethod = history[methodName];

    if (typeof originalMethod !== "function") {
      return;
    }

    history[methodName] = function patchedHistoryMethod(...args) {
      const result = originalMethod.apply(this, args);
      window.dispatchEvent(new Event("job-site-routechange"));
      return result;
    };
  }

  if (!globalThis.JobSiteHistoryPatched) {
    patchHistoryMethod("pushState");
    patchHistoryMethod("replaceState");
    globalThis.JobSiteHistoryPatched = true;
  }

  window.addEventListener("job-site-routechange", handleRouteChange);
  window.addEventListener("popstate", handleRouteChange);
  window.addEventListener("hashchange", handleRouteChange);

  const navigationObserver = new MutationObserver(handleRouteChange);
  navigationObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });

  activateMatchingPage();
})();
