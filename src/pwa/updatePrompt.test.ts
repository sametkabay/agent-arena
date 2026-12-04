import { describe, expect, it } from "vitest";
import { buildUpdatePrompt, updateCutsLiveSession } from "./updatePrompt.ts";

const copy = {
  "pwa.updateTitle": "A new version is ready",
  "pwa.updateBody": "Reload to use the new build.",
  "pwa.updateBodyLive": "Reload will close the open chat or map editor.",
  "pwa.updateReload": "Reload",
  "pwa.updateLater": "Later",
} as const;

const t = (key: keyof typeof copy) => copy[key];

describe("update prompt", () => {
  it("warns that a live session will be cut, and stays quiet when idle", () => {
    expect(updateCutsLiveSession(true)).toBe(true);
    expect(updateCutsLiveSession(false)).toBe(false);
    expect(buildUpdatePrompt(false, t).body).toBe(copy["pwa.updateBody"]);
    expect(buildUpdatePrompt(true, t).body).toBe(copy["pwa.updateBodyLive"]);
    expect(buildUpdatePrompt(true, t).title).toBe(copy["pwa.updateTitle"]);
  });
});
