import { describe, expect, it } from "vitest";
import {
  decideApplyUpdate,
  decideControllerChange,
  decideControllingReload,
} from "./reloadPolicy.ts";

describe("reloadPolicy", () => {
  it("reloads only the tab that asked when the worker takes control", () => {
    expect(decideControllingReload(true)).toBe("reload");
    expect(decideControllingReload(false)).toBe("prompt");
  });

  it("reloads immediately when the new worker already controls this tab", () => {
    expect(decideApplyUpdate(true)).toBe("reload-now");
    expect(decideApplyUpdate(false)).toBe("skip-waiting");
  });

  it("ignores the first clientsClaim, then reloads or prompts on update", () => {
    // First visit: SW claims before any user Reload — never auto-refresh.
    expect(decideControllerChange(false, false)).toBe("ignore-first-claim");
    // Controller-less tab that already asked for Reload (e.g. after Shift-Reload):
    expect(decideControllerChange(false, true)).toBe("reload");

    // After a controller exists (first visit claimed, or page opened under one):
    expect(decideControllerChange(true, true)).toBe("reload");
    expect(decideControllerChange(true, false)).toBe("prompt");
  });
});
