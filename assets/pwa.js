if ('serviceWorker' in navigator && !window.Capacitor?.isNativePlatform?.()) {
  navigator.serviceWorker.register('./sw.js').catch(error => {
    console.warn('GRAVER: modalità offline non disponibile.', error);
  });
}
