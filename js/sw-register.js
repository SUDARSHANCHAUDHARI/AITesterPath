// Registers the service worker for offline use.
// Paths are resolved from this file, so it works from any page depth and under a subpath.
// Load as a module: <script type="module" src="js/sw-register.js"></script>

if ("serviceWorker" in navigator) {
  const workerUrl = new URL("../sw.js", import.meta.url);
  const scope = new URL("../", import.meta.url);
  navigator.serviceWorker.register(workerUrl, { scope: scope.href }).catch((err) => {
    console.warn("Offline support is not available:", err);
  });
}
