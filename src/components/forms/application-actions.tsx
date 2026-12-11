"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui";

export function ApplicationActions({
  applicationId,
  status,
  jobType,
  jobSlug,
}: {
  applicationId: string;
  status: string;
  jobType: "OFFER" | "MISSION";
  jobSlug: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<"ACCEPT" | "REJECT" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(action: "ACCEPT" | "REJECT") {
    if (action === "ACCEPT" && jobType === "MISSION") {
      const confirmed = window.confirm(
        "Sélectionner ce prestataire ? Vous devrez ensuite bloquer le paiement de la mission via mobile money avant le démarrage."
      );
      if (!confirmed) return;
    }
    setLoading(action);
    setError(null);
    try {
      const res = await fetch(`/api/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Action impossible");
      } else {
        if (action === "ACCEPT") {
          router.push(`/dashboard/missions?job=${jobSlug}`);
        }
        router.refresh();
      }
    } catch {
      setError("Erreur réseau");
    } finally {
      setLoading(null);
    }
  }

  if (status !== "PENDING") return null;

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <Button size="sm" onClick={() => decide("ACCEPT")} disabled={loading !== null}>
          <Check className="h-4 w-4" />
          {loading === "ACCEPT" ? "…" : jobType === "MISSION" ? "Sélectionner" : "Accepter"}
        </Button>
        <Button size="sm" variant="outline" onClick={() => decide("REJECT")} disabled={loading !== null}>
          <X className="h-4 w-4" />
          {loading === "REJECT" ? "…" : "Refuser"}
        </Button>
      </div>
      {error ? <span className="text-xs text-red-600">{error}</span> : null}
    </div>
  );
}
