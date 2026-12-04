import { useCallback, useEffect, useRef, useState } from "react";
import { decideApplyUpdate, decideControllerChange } from "./reloadPolicy.ts";
import { registerServiceWorker, type SwUpdater } from "./registerSw.ts";

export interface PwaUpdate {
  needRefresh: boolean;
  applyUpdate: () => void;
  dismiss: () => void;
}

/** Wires `virtual:pwa-register` (prompt) into React state for the update banner. */
export function usePwaUpdate(): PwaUpdate {
  const [needRefresh, setNeedRefresh] = useState(false);
  const updater = useRef<SwUpdater | null>(null);
  /** This tab's Reload button was pressed; a later controllerchange may reload. */
  const reloadRequested = useRef(false);
  /** Another tab already activated the worker; Reload only needs `location.reload()`. */
  const alreadyActivated = useRef(false);

  useEffect(() => {
    let cancelled = false;
    // Snapshot before any listener: a controller here means claim already happened
    // (or the page opened under an existing worker). A later change is an update.
    let hadController =
      typeof navigator !== "undefined" && "serviceWorker" in navigator
        ? Boolean(navigator.serviceWorker.controller)
        : false;

    const showPrompt = () => {
      if (!cancelled) setNeedRefresh(true);
    };

    const onControllerChange = () => {
      if (cancelled) return;
      const action = decideControllerChange(
        hadController,
        reloadRequested.current,
      );
      hadController = true;
      if (action === "ignore-first-claim") return;
      if (action === "reload") {
        window.location.reload();
        return;
      }
      // Another tab (or an unsolicited activation) took control. Keep / restore the
      // prompt so this tab can still Reload when the user is ready.
      alreadyActivated.current = true;
      showPrompt();
    };

    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        onControllerChange,
      );
    }

    void registerServiceWorker({
      onNeedRefresh: showPrompt,
      // Intentionally empty: workbox `isUpdate` skips first-visit tabs. Reload /
      // prompt is owned by `controllerchange` above.
      onNeedReload: () => undefined,
    }).then((update) => {
      if (!cancelled) updater.current = update;
    });

    // Stale chunk after a precache cleanup: surface the update prompt. Do not
    // `preventDefault` — that makes `import()` resolve to `undefined` and blank
    // the tree; the lazy ErrorBoundary handles the thrown load failure.
    const onPreloadError = () => {
      alreadyActivated.current = true;
      showPrompt();
    };
    window.addEventListener("vite:preloadError", onPreloadError);

    return () => {
      cancelled = true;
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        navigator.serviceWorker.removeEventListener(
          "controllerchange",
          onControllerChange,
        );
      }
      window.removeEventListener("vite:preloadError", onPreloadError);
    };
  }, []);

  const applyUpdate = useCallback(() => {
    if (decideApplyUpdate(alreadyActivated.current) === "reload-now") {
      window.location.reload();
      return;
    }
    reloadRequested.current = true;
    setNeedRefresh(false);
    void updater.current?.(true);
  }, []);

  const dismiss = useCallback(() => setNeedRefresh(false), []);

  return { needRefresh, applyUpdate, dismiss };
}
