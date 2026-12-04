import { useTranslation } from "react-i18next";
import { useArenaStore } from "@/store/arenaStore";
import { buildUpdatePrompt } from "./updatePrompt.ts";
import { useOnline } from "./useOnline.ts";
import { usePwaUpdate } from "./usePwaUpdate.ts";

/**
 * Offline status strip and the "new version" prompt.
 * Offline never blocks a model call; loopback providers can still answer when the
 * browser reports offline. Idle chatter uses a separate offline toast throttle.
 */
export function PwaNotices() {
  const { t } = useTranslation();
  const online = useOnline();
  const { needRefresh, applyUpdate, dismiss } = usePwaUpdate();
  const chatOpen = useArenaStore((s) => s.chatOpen);
  const mapEditorOpen = useArenaStore((s) => s.mapEditorOpen);
  const liveSession = chatOpen || mapEditorOpen;
  const update = buildUpdatePrompt(liveSession, (key) => t(key));

  if (online && !needRefresh) return null;

  return (
    <div className="pwa-notices" data-testid="pwa-notices">
      {!online ? (
        <div
          className="pwa-notice pwa-notice--offline"
          data-testid="offline-banner"
          role="status"
        >
          <strong className="pwa-notice__title">{t("pwa.offlineTitle")}</strong>
          <p className="pwa-notice__body">{t("pwa.offlineBody")}</p>
        </div>
      ) : null}
      {needRefresh ? (
        <div
          className="pwa-notice pwa-notice--update"
          data-testid="pwa-update-banner"
          role="status"
        >
          <div className="pwa-notice__copy">
            <strong className="pwa-notice__title">{update.title}</strong>
            <p className="pwa-notice__body">{update.body}</p>
          </div>
          <div className="pwa-update-actions">
            <button
              type="button"
              className="pwa-update-actions__reload"
              onClick={applyUpdate}
            >
              {update.reload}
            </button>
            <button
              type="button"
              className="pwa-update-actions__later"
              onClick={dismiss}
            >
              {update.later}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
