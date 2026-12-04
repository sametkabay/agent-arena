/**
 * Pure copy helpers for the "new version available" prompt.
 * Reloading swaps the service worker and remounts the page; an open chat or map
 * editor session in this window would be interrupted.
 */

export interface UpdatePromptCopy {
  title: string;
  body: string;
  reload: string;
  later: string;
}

export type UpdatePromptKey =
  | "pwa.updateTitle"
  | "pwa.updateBody"
  | "pwa.updateBodyLive"
  | "pwa.updateReload"
  | "pwa.updateLater";

export function buildUpdatePrompt(
  liveSession: boolean,
  t: (key: UpdatePromptKey) => string,
): UpdatePromptCopy {
  return {
    title: t("pwa.updateTitle"),
    body: liveSession ? t("pwa.updateBodyLive") : t("pwa.updateBody"),
    reload: t("pwa.updateReload"),
    later: t("pwa.updateLater"),
  };
}

/** Open private chat or map editor means Reload remounts that UI mid-session. */
export function updateCutsLiveSession(liveSession: boolean): boolean {
  return liveSession;
}
