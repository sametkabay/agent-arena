/**
 * True when the model talks to a host on this device (Ollama, local OpenAI-compatible,
 * or the Vite dev proxies). The browser can report `navigator.onLine === false` while
 * these still answer.
 */
export function isLoopbackModelBaseUrl(baseUrl: string | undefined | null): boolean {
  if (typeof baseUrl !== "string") return false;
  const trimmed = baseUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/ollama") || trimmed.startsWith("/local-llm/")) return true;
  try {
    const u = new URL(trimmed);
    return (
      u.hostname === "localhost" ||
      u.hostname === "127.0.0.1" ||
      u.hostname === "[::1]"
    );
  } catch {
    return false;
  }
}
