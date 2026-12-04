export interface RegisterSwHandlers {
  onNeedRefresh: () => void;
  /**
   * Passed through so vite-plugin-pwa does not fall back to `location.reload()`.
   * Reload / prompt after activation is owned by our `controllerchange` listener
   * (`usePwaUpdate`): the plugin's `isUpdate` flag is wrong on a first visit.
   */
  onNeedReload: () => void;
  onOfflineReady?: () => void;
  /** Fired when registration itself fails (not update checks). */
  onRegisterError?: (error: unknown) => void;
}

/** Asks the waiting worker to activate. Document reload is owned by the tab. */
export type SwUpdater = (reloadPage?: boolean) => Promise<void>;

const UPDATE_CHECK_MS = 60 * 60 * 1000;

function warnRegisterError(error: unknown): void {
  // No URLs with query secrets — message/name only.
  const detail =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : String(error);
  console.warn("[pwa] service worker registration failed:", detail);
}

/**
 * Registers the production service worker (prompt mode). Dev keeps the worker off
 * (`devOptions.enabled: false` in the Vite PWA plugin), so this is a no-op there.
 * Long-lived tabs poll `registration.update()` hourly so a deploy still surfaces.
 */
export async function registerServiceWorker(
  handlers: RegisterSwHandlers,
): Promise<SwUpdater | null> {
  if (import.meta.env.DEV) return null;
  try {
    const { registerSW } = await import("virtual:pwa-register");
    return registerSW({
      immediate: true,
      onNeedRefresh: handlers.onNeedRefresh,
      onNeedReload: handlers.onNeedReload,
      onOfflineReady: handlers.onOfflineReady,
      onRegisterError(error) {
        warnRegisterError(error);
        handlers.onRegisterError?.(error);
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        window.setInterval(() => {
          void registration.update().catch((error: unknown) => {
            // Offline / aborted update checks are expected; do not throw.
            const detail =
              error instanceof Error
                ? `${error.name}: ${error.message}`
                : String(error);
            console.warn("[pwa] service worker update check failed:", detail);
          });
        }, UPDATE_CHECK_MS);
      },
    });
  } catch (error) {
    warnRegisterError(error);
    handlers.onRegisterError?.(error);
    return null;
  }
}
