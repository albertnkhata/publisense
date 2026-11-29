/**
 * PWA plumbing (public/sw.js, public/manifest.webmanifest).
 * - registerServiceWorker: production builds only. When a new deploy's worker
 *   is installed and waiting, `onUpdate` gets an `apply` that activates it and
 *   reloads once it takes control — unless the page already loaded that same
 *   build version over network-first navigation, in which case the waiting
 *   worker is promoted quietly with no toast or reload.
 * - Installing is left to the browser's own UI (Chrome's prompt and menu,
 *   iOS Share, then Add to Home Screen). The site shows no install button.
 */

const VISIBILITY_UPDATE_COOLDOWN_MS = 60_000;
const HOURLY_UPDATE_MS = 60 * 60 * 1000;
const VERSION_QUERY_TIMEOUT_MS = 400;

export function readAppVersion(): string | null {
  return document.querySelector('meta[name="app-version"]')?.getAttribute('content') ?? null;
}

function queryWorkerVersion(worker: ServiceWorker): Promise<string | null> {
  if (typeof MessageChannel === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    let settled = false;
    const finish = (v: string | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      channel.port1.onmessage = null;
      resolve(v);
    };
    const timer = window.setTimeout(() => finish(null), VERSION_QUERY_TIMEOUT_MS);
    channel.port1.onmessage = (event) => finish(typeof event.data === 'string' ? event.data : null);
    try {
      worker.postMessage('GET_VERSION', [channel.port2]);
    } catch {
      finish(null);
    }
  });
}

export function registerServiceWorker(onUpdate: (apply: () => void) => void): () => void {
  if (!('serviceWorker' in navigator)) return () => undefined;

  let disposed = false;
  const cleanups: Array<() => void> = [];
  const seen = new WeakSet<ServiceWorker>();
  let lastUpdateCheck = 0;

  const start = async () => {
    if (disposed) return;
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      if (disposed) return;
      lastUpdateCheck = Date.now();

      // A controller already exists, so a newly installed worker is an update (not the first install).
      const offer = async (w: ServiceWorker | null) => {
        if (disposed || !w || !navigator.serviceWorker.controller || seen.has(w)) return;
        seen.add(w);

        const pageVersion = readAppVersion();
        if (pageVersion) {
          const workerVersion = await queryWorkerVersion(w);
          if (disposed) return;
          if (workerVersion === pageVersion) {
            // Fresh network-first load/reload already running this build: promote quietly.
            w.postMessage('SKIP_WAITING');
            return;
          }
        }

        onUpdate(() => {
          let reloaded = false;
          navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (reloaded) return;
            reloaded = true;
            window.location.reload();
          });
          w.postMessage('SKIP_WAITING');
        });
      };

      if (reg.waiting) void offer(reg.waiting);

      const onUpdateFound = () => {
        const w = reg.installing;
        if (!w) return;
        const onStateChange = () => {
          if (w.state === 'installed') void offer(w);
        };
        w.addEventListener('statechange', onStateChange);
        cleanups.push(() => w.removeEventListener('statechange', onStateChange));
      };
      reg.addEventListener('updatefound', onUpdateFound);
      cleanups.push(() => reg.removeEventListener('updatefound', onUpdateFound));

      // Check for a new deploy when the tab returns to foreground (throttled) and hourly for long-lived tabs.
      const checkForUpdate = () => {
        lastUpdateCheck = Date.now();
        void reg.update().catch(() => undefined);
      };
      const onVisibility = () => {
        if (document.visibilityState === 'visible' && Date.now() - lastUpdateCheck >= VISIBILITY_UPDATE_COOLDOWN_MS) {
          checkForUpdate();
        }
      };
      document.addEventListener('visibilitychange', onVisibility);
      cleanups.push(() => document.removeEventListener('visibilitychange', onVisibility));

      const intervalId = window.setInterval(checkForUpdate, HOURLY_UPDATE_MS);
      cleanups.push(() => window.clearInterval(intervalId));
    } catch {
      // No service worker: the app works exactly as before.
    }
  };

  if (document.readyState === 'complete') {
    void start();
  } else {
    const onLoad = () => void start();
    window.addEventListener('load', onLoad, { once: true });
    cleanups.push(() => window.removeEventListener('load', onLoad));
  }

  return () => {
    disposed = true;
    for (const fn of cleanups) fn();
    cleanups.length = 0;
  };
}
