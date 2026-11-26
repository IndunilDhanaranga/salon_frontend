// Retain the browser's single-use install event before React or API initialization.
window.addEventListener("beforeinstallprompt", function (event) {
  event.preventDefault();
  window.salonInstallPrompt = event;
});

window.addEventListener("appinstalled", function () {
  window.salonInstallPrompt = null;
});
