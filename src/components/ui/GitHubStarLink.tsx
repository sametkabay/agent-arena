import { useEffect, useState } from "react";
import { fetchStarCount, formatStarCount, REPO_URL } from "@/lib/githubStars";

// The label is the same in every UI language, so it is not a locale key.
const LABEL = "Star on GitHub";

// One request per page load: the HUD remounts and the API is rate limited.
let pending: Promise<number | null> | null = null;

export function GitHubStarLink() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    pending ??= fetchStarCount();
    void pending.then((value) => {
      if (alive) setCount(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  return <GitHubStarView count={count} />;
}

export function GitHubStarView({ count }: { count: number | null }) {
  const shown = count === null ? null : formatStarCount(count);
  return (
    <a
      className="hud__star"
      href={REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      lang="en"
    >
      <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden>
        <path
          fill="currentColor"
          d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9Z"
        />
      </svg>
      <span className="hud__star-label">{LABEL}</span>
      {shown !== null && " "}
      {shown !== null && <span className="hud__star-count">{shown}</span>}
    </a>
  );
}
