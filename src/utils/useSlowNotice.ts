import { useEffect, useState } from "react";

export function useSlowNotice(active: boolean, delayMs = 2500) {
  const [slow, setSlow] = useState(false);
  const [trackedActive, setTrackedActive] = useState(active);

  if (active !== trackedActive) {
    setTrackedActive(active);
    setSlow(false);
  }

  useEffect(() => {
    if (!active) return;
    const id = window.setTimeout(() => setSlow(true), delayMs);
    return () => window.clearTimeout(id);
  }, [active, delayMs]);

  return active && slow;
}
