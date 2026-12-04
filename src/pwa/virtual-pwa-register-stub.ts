/** Vitest stand-in for `virtual:pwa-register` (the real module is provided by vite-plugin-pwa). */
export function registerSW(_options?: {
  immediate?: boolean;
  onNeedRefresh?: () => void;
  onNeedReload?: () => void;
  onOfflineReady?: () => void;
  onRegisterError?: (error: Error) => void;
  onRegisteredSW?: (
    swUrl: string,
    registration: ServiceWorkerRegistration | undefined,
  ) => void;
}): (reloadPage?: boolean) => Promise<void> {
  return async () => undefined;
}
