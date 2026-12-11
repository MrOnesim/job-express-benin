"use client";

import { useEffect, useRef } from "react";

/** Compteur de vues : un seul appel par montée de page. */
export function ViewTracker({ jobId }: { jobId: string }) {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    fetch(`/api/jobs/${jobId}/view`, { method: "POST" }).catch(() => undefined);
  }, [jobId]);
  return null;
}
