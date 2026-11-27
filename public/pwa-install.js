// Retain the browser's single-use prompt while the user signs in.
(function () {
  const storageKey = "salon_pwa_installed";
  const state = {
    prompt: null,
    offered: false,
    installed: false,
    markInstalled() {
      state.prompt = null;
      state.installed = true;
      updateStorage(true);
      notify();
    },
  };

  function notify() {
    window.dispatchEvent(new Event("salon:pwa-install-change"));
  }

  function updateStorage(installed) {
    try {
      if (installed) {
        localStorage.setItem(storageKey, "1");
      } else {
        localStorage.removeItem(storageKey);
      }
    } catch {
      // The current page still tracks installation when storage is unavailable.
    }
  }

  try {
    state.installed = localStorage.getItem(storageKey) === "1";
  } catch {
    // Storage may be unavailable in private browsing.
  }
  window.salonPwaInstall = state;

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    state.prompt = event;
    state.offered = true;
    state.installed = false;
    // A fresh offer means the browser can install the app again.
    updateStorage(false);
    notify();
  });

  window.addEventListener("appinstalled", state.markInstalled);
  window.addEventListener("storage", function (event) {
    if (event.key !== storageKey) return;
    state.installed = event.newValue === "1";
    if (state.installed) state.prompt = null;
    notify();
  });
  notify();
})();
