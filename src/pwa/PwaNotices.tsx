import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useArenaStore } from "@/store/arenaStore";
import { buildUpdatePrompt } from "./updatePrompt.ts";
import { useOnline } from "./useOnline.ts";
import { usePwaUpdate } from "./usePwaUpdate.ts";

/**
 * Offline status strip and the "new version" prompt.
 * Offline never blocks a model call; loopback providers can still answer when the
 * browser reports offline. Idle chatter uses a separate offline toast throttle.
 *
 * On narrow viewports the notices stay compact, sit clear of Agents/Maps, and can
 * be dismissed so no control stays covered.
 */
export function PwaNotices() {
  const { t } = useTranslation();
  const online = useOnline();
  const { needRefresh, applyUpdate, dismiss } = usePwaUpdate();
  const chatOpen = useArenaStore((s) => s.chatOpen);
  const mapEditorOpen = useArenaStore((s) => s.mapEditorOpen);
  const liveSession = chatOpen || mapEditorOpen;
  const update = buildUpdatePrompt(liveSession, (key) => t(key));

  const [offlineDismissed, setOfflineDismissed] = useState(false);
  const [offlineExpanded, setOfflineExpanded] = useState(false);

  useEffect(() => {
    if (online) {
      setOfflineDismissed(false);
      setOfflineExpanded(false);
    }
  }, [online]);

  const showOffline = !online && !offlineDismissed;
  if (!showOffline && !needRefresh) return null;

  return (
    <div className="pwa-notices" data-testid="pwa-notices">
      {showOffline ? (
        <div
          className={
            "pwa-notice pwa-notice--offline" +
            (offlineExpanded ? " pwa-notice--expanded" : " pwa-notice--compact")
          }
          data-testid="offline-banner"
          role="status"
        >
          <div className="pwa-notice__copy">
            <strong className="pwa-notice__title">{t("pwa.offlineTitle")}</strong>
            <p className="pwa-notice__body">{t("pwa.offlineBody")}</p>
          </div>
          <div className="pwa-notice__actions">
            <button
              type="button"
              className="pwa-notice__detail"
              onClick={() => setOfflineExpanded(true)}
              aria-label={t("pwa.offlineShowDetail")}
              hidden={offlineExpanded}
            >
              {t("pwa.offlineShowDetail")}
            </button>
            <button
              type="button"
              className="pwa-notice__dismiss"
              onClick={() => setOfflineDismissed(true)}
              aria-label={t("pwa.offlineDismiss")}
            >
              {t("pwa.offlineDismiss")}
            </button>
          </div>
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
