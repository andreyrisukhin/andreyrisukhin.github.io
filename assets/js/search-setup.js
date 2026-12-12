(() => {
  let loadingPromise = null;
  let loaded = false;

  const getNinja = () => document.querySelector("ninja-keys");

  const syncSearchTheme = () => {
    const ninja = getNinja();
    if (!ninja || typeof determineComputedTheme !== "function") return;
    if (determineComputedTheme() === "dark") {
      ninja.classList.add("dark");
    } else {
      ninja.classList.remove("dark");
    }
  };

  const loadScript = (src) =>
    new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });

  const ensureSearchLoaded = () => {
    if (loaded) return Promise.resolve();
    if (loadingPromise) return loadingPromise;
    const ninja = getNinja();
    if (!ninja) return Promise.resolve();
    const moduleUrl = ninja.dataset.moduleUrl;
    const dataUrl = ninja.dataset.searchDataUrl;
    loadingPromise = Promise.all([moduleUrl ? import(moduleUrl) : Promise.resolve(), dataUrl ? loadScript(dataUrl) : Promise.resolve()])
      .then(() => (window.customElements ? customElements.whenDefined("ninja-keys") : undefined))
      .then(() => {
        loaded = true;
        syncSearchTheme();
      })
      .catch((error) => {
        loadingPromise = null;
        throw error;
      });
    return loadingPromise;
  };

  window.openSearchModal = () => {
    if (typeof window.$ === "function") {
      const $navbarNav = window.$("#navbarNav");
      if ($navbarNav.hasClass("show")) {
        $navbarNav.collapse("hide");
      }
    }
    const ninja = getNinja();
    if (!ninja) return;
    ensureSearchLoaded()
      .then(() => {
        if (typeof ninja.open === "function") ninja.open();
      })
      .catch(() => {});
  };

  // Intercept Cmd+K / Ctrl+K before ninja-keys is loaded.
  document.addEventListener("keydown", (event) => {
    if (loaded) return;
    if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
      event.preventDefault();
      window.openSearchModal();
    }
  });
})();
