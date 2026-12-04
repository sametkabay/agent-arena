/**
 * When a waiting service worker takes control, vite-plugin-pwa would reload every
 * client that saw the update. We only reload the tab that asked for it; others keep
 * (or regain) the update prompt and reload themselves later.
 */
export function decideControllingReload(
  reloadRequestedByThisTab: boolean,
): "reload" | "prompt" {
  return reloadRequestedByThisTab ? "reload" : "prompt";
}

/**
 * After another tab activated the worker, skipWaiting is a no-op here — Reload must
 * still refresh this document so it picks up the new shell.
 */
export function decideApplyUpdate(
  alreadyActivated: boolean,
): "reload-now" | "skip-waiting" {
  return alreadyActivated ? "reload-now" : "skip-waiting";
}

/**
 * Classify `navigator.serviceWorker` `controllerchange`.
 *
 * workbox-window sets `isUpdate` only from whether a controller existed at
 * `register()` time. On a first visit that is false even after `clientsClaim`, so
 * vite-plugin-pwa's `onNeedReload` never fires. We listen ourselves and treat the
 * first claim separately from a later update taking control.
 *
 * Exception: if this tab already pressed Reload (e.g. Shift-Reload left the page
 * without a controller, then skipWaiting claimed), honour that request — do not
 * ignore the claim.
 */
export function decideControllerChange(
  hadControllerBefore: boolean,
  reloadRequestedByThisTab: boolean,
): "ignore-first-claim" | "reload" | "prompt" {
  if (!hadControllerBefore && !reloadRequestedByThisTab) {
    return "ignore-first-claim";
  }
  return decideControllingReload(reloadRequestedByThisTab);
}
