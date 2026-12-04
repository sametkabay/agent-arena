import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { GitHubStarView } from "@/components/ui/GitHubStarLink";
import { fetchStarCount, formatStarCount, REPO_API_URL } from "@/lib/githubStars";

const reply = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

const render = (count: number | null) =>
  renderToStaticMarkup(createElement(GitHubStarView, { count }));

describe("GitHub star link", () => {
  it("renders a safe new-tab link to the repository with the count", () => {
    const html = render(1234);
    expect(html).toContain('href="https://github.com/sametkabay/agent-arena"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Star on GitHub");
    expect(html).toContain("1.2K");
  });

  it("keeps the invite and link when there is no count", () => {
    const html = render(null);
    expect(html).toContain('href="https://github.com/sametkabay/agent-arena"');
    expect(html).toContain("Star on GitHub");
    expect(html).not.toContain("hud__star-count");
  });

  it("reads the count from the public API without a token", async () => {
    const f = reply({ stargazers_count: 7 });
    await expect(fetchStarCount(f)).resolves.toBe(7);
    const [url, init] = vi.mocked(f).mock.calls[0]!;
    expect(url).toBe(REPO_API_URL);
    expect(JSON.stringify(init?.headers)).not.toContain("Authorization");
  });

  it("falls back to null on rate limit, bad body, network error and timeout", async () => {
    await expect(fetchStarCount(reply({}, 403))).resolves.toBeNull();
    await expect(fetchStarCount(reply({ stargazers_count: "7" }))).resolves.toBeNull();
    await expect(fetchStarCount(vi.fn().mockRejectedValue(new Error("offline")))).resolves.toBeNull();
    const hang = ((_: string, init: RequestInit) =>
      new Promise((_resolve, reject) => {
        init.signal!.addEventListener("abort", () => reject(init.signal!.reason));
      })) as unknown as typeof fetch;
    await expect(fetchStarCount(hang, 10)).resolves.toBeNull();
  });

  it("formats small counts as-is", () => {
    expect(formatStarCount(12)).toBe("12");
  });
});
