import { describe, expect, it } from "vitest";
import { isLoopbackModelBaseUrl } from "./loopbackUrl";

describe("isLoopbackModelBaseUrl", () => {
  it("accepts localhost, loopback IPs, and Vite local proxies", () => {
    expect(isLoopbackModelBaseUrl("http://localhost:11434")).toBe(true);
    expect(isLoopbackModelBaseUrl("http://127.0.0.1:11434/v1")).toBe(true);
    expect(isLoopbackModelBaseUrl("http://[::1]:8080")).toBe(true);
    expect(isLoopbackModelBaseUrl("/ollama")).toBe(true);
    expect(isLoopbackModelBaseUrl("/local-llm/127.0.0.1/8080/v1")).toBe(true);
  });

  it("rejects remote hosts and empty values", () => {
    expect(isLoopbackModelBaseUrl("https://api.openai.com/v1")).toBe(false);
    expect(isLoopbackModelBaseUrl("")).toBe(false);
    expect(isLoopbackModelBaseUrl(null)).toBe(false);
    expect(isLoopbackModelBaseUrl("not a url")).toBe(false);
  });
});
