"use client";

import { useEffect } from "react";

type Props = {
  /** Canonical URL of the twin on this page (see `buildTwinUrl`). */
  url: string;
};

/**
 * Softly swaps the address bar to the twin's canonical form — e.g.
 * `/browse/{id}` → `/browse/TASK-34`, or a PAGE twin opened by id → its short
 * route `/all-tools` — without a navigation or a re-render.
 */
export function TwinUrlNormalizer({ url }: Props) {
  useEffect(() => {
    if (window.location.pathname === url) return;

    window.history.replaceState(
      null,
      "",
      `${url}${window.location.search}${window.location.hash}`
    );
  }, [url]);

  return null;
}
