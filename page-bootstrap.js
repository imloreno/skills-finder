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

  let activeControllers = new Map();
  let lastUrl = location.href;

  function activateMatchingPages() {
    const pages = siteRegistry.getMatchingPages(location.href);

    if (!pages.length) {
      for (const controller of activeControllers.values()) {
        controller.stop();
      }

      activeControllers.clear();
      return;
    }

    for (const [id, controller] of activeControllers) {
      const stillMatches = pages.some((page) => page.id === id);

      if (!stillMatches) {
        controller.stop();
        activeControllers.delete(id);
      }
    }

    for (const page of pages) {
      if (activeControllers.has(page.id)) {
        continue;
      }

      const createPageController = pageModules[page.id];

      if (typeof createPageController !== "function") {
        continue;
      }

      const controller = createPageController(page);
      activeControllers.set(
        page.id,
        controller && typeof controller.stop === "function" ? controller : { stop() {} },
      );
    }
  }

  function handleRouteChange() {
    const nextUrl = location.href;

    if (nextUrl === lastUrl && activeControllers.size) {
      return;
    }

    lastUrl = nextUrl;
    activateMatchingPages();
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

  activateMatchingPages();
})();
