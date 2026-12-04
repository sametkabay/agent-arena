import { useEffect } from "react";
import { NameGate } from "@/components/NameGate";
import { Hud } from "@/components/Hud";
import { ArenaSidePanels } from "@/components/ArenaSidePanels";
import { ChatPanel } from "@/components/ChatPanel";
import { FloatingChatLog } from "@/components/FloatingChatLog";
import { AgentChatterLoop } from "@/components/AgentChatterLoop";
import { SettingsModal } from "@/components/SettingsModal";
import { OnboardingOverlays } from "@/components/OnboardingOverlays";
import { MapEditor } from "@/components/MapEditor";
import { ArenaScene } from "@/components/scene/ArenaScene";
import { Toast } from "@/components/ui/Toast";
import { PwaNotices } from "@/pwa/PwaNotices";
import { useArenaStore } from "@/store/arenaStore";
import {
  ensureUserAssetsHydrated,
  listenUserAssetBroadcast,
} from "@/store/userAssetStore";
import { appConfig } from "@/lib/config";
import { dismissBootLoading } from "@/lib/bootLoading";

export default function App() {
  const hydrate = useArenaStore((s) => s.hydrate);
  const userName = useArenaStore((s) => s.userName);
  const toast = useArenaStore((s) => s.toast);
  const mapEditorOpen = useArenaStore((s) => s.mapEditorOpen);
  const dayNight = useArenaStore((s) => s.dayNight);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Hydrate custom models at app shell so the arena scene can resolve them
  // before the map editor opens (B1).
  useEffect(() => {
    ensureUserAssetsHydrated();
    return listenUserAssetBroadcast();
  }, []);

  // Remove the inline index.html splash after the first React paint.
  useEffect(() => {
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => dismissBootLoading());
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.dayNight = dayNight;
  }, [dayNight]);

  // Smooth day/night blend even when the arena Canvas is dormant (map editor open).
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = useArenaStore.getState();
      const target = s.dayNight === "night" ? 1 : 0;
      if (Math.abs(s.dayNightBlend - target) > 0.001) {
        const dir = target > s.dayNightBlend ? 1 : -1;
        let next = s.dayNightBlend + dir * appConfig.ui.dayNightBlendSpeed * dt;
        next = Math.min(1, Math.max(0, next));
        if (Math.abs(next - target) < 0.01) next = target;
        useArenaStore.setState({ dayNightBlend: next });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // One PwaNotices mount for the whole app shell so NameGate → arena does not
  // remount the SW registration, timers, or dismiss/update state.
  return (
    // Toast placement rules are scoped to `.app:has(...)`, so the wrapper
    // must stay around the toast.
    <div className="app" data-day-night={dayNight}>
      {!userName ? (
        <NameGate />
      ) : (
        <>
          {/* Keep the arena WebGL context alive while the map editor is open —
              remounting the Canvas each time caused "Context Lost" warnings. */}
          <div
            className={
              "arena-layer" + (mapEditorOpen ? " arena-layer--dormant" : "")
            }
            aria-hidden={mapEditorOpen}
          >
            <ArenaScene dormant={mapEditorOpen} />
          </div>
          {!mapEditorOpen && (
            <>
              <Hud />
              <ArenaSidePanels />
              <ChatPanel />
              <FloatingChatLog />
              <AgentChatterLoop />
              <SettingsModal />
              <OnboardingOverlays />
            </>
          )}
          <MapEditor />
        </>
      )}
      <PwaNotices />
      {toast && <Toast message={toast} />}
    </div>
  );
}
