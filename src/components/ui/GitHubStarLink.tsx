import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { fetchStarCount, formatStarCount, REPO_URL } from "@/lib/githubStars";

// One request per page load: the HUD remounts and the API is rate limited.
let pending: Promise<number | null> | null = null;

export function GitHubStarLink() {
  const { t } = useTranslation();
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

  return (
    <GitHubStarView count={count} label={t("hud.star")} title={t("hud.starTitle")} />
  );
}

export function GitHubStarView({
  count,
  label,
  title,
}: {
  count: number | null;
  label: string;
  title: string;
}) {
  const shown = count === null ? null : formatStarCount(count);
  return (
    <a
      className="hud__star"
      href={REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={shown === null ? title : `${title} (${shown})`}
      title={title}
    >
      <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden>
        <path
          fill="currentColor"
          d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9Z"
        />
      </svg>
      <span className="hud__star-label">{label}</span>
      {shown !== null && <span className="hud__star-count">{shown}</span>}
    </a>
  );
}
