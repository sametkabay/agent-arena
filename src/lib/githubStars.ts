export const REPO_URL = "https://github.com/sametkabay/agent-arena";
export const REPO_API_URL = "https://api.github.com/repos/sametkabay/agent-arena";

const TIMEOUT_MS = 4000;

/** Public, unauthenticated star count. Any failure or slow reply yields null. */
export async function fetchStarCount(
  fetchImpl: typeof fetch = fetch,
  timeoutMs = TIMEOUT_MS,
): Promise<number | null> {
  try {
    const res = await fetchImpl(REPO_API_URL, {
      headers: { Accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { stargazers_count?: unknown };
    const count = body.stargazers_count;
    return typeof count === "number" && Number.isInteger(count) && count >= 0
      ? count
      : null;
  } catch {
    return null;
  }
}

/** GitHub-style short form ("1.2K") in every language, so the HUD width stays predictable. */
export function formatStarCount(count: number): string {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(count);
}
