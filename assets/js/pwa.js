/* Register the offline service worker from the site root, whatever page we are on. */
if ('serviceWorker' in navigator && document.currentScript) {
  const workerUrl = new URL('../../sw.js', document.currentScript.src);
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(workerUrl, { updateViaCache: 'none' })
      .catch((error) => console.warn('Offline mode is unavailable:', error));
  });
}
