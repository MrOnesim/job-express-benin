"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Gavel } from "lucide-react";
import { Button } from "@/components/ui";

export function DisputeResolution({ escrowId }: { escrowId: string }) {
  const router = useRouter();
  const [outcome, setOutcome] = useState<"RELEASE" | "REFUND">("RELEASE");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function resolve() {
    const msg =
      outcome === "RELEASE"
        ? "Confirmer la libération des fonds au prestataire ?"
        : "Confirmer le remboursement intégral au client ?";
    if (!window.confirm(msg)) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/disputes/${escrowId}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome, note }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Résolution impossible");
      } else {
        router.refresh();
      }
    } catch {
      setError("Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={outcome}
          onChange={(e) => setOutcome(e.target.value as "RELEASE" | "REFUND")}
          className="select w-full sm:w-auto sm:max-w-64"
          aria-label="Décision d'arbitrage"
        >
          <option value="RELEASE">Payer le prestataire (moins commission)</option>
          <option value="REFUND">Rembourser le client (intégral)</option>
        </select>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note d'arbitrage (optionnelle)"
          className="input w-full sm:w-auto sm:max-w-72"
        />
        <Button size="sm" onClick={resolve} disabled={loading}>
          <Gavel className="h-4 w-4" />
          {loading ? "…" : "Rendre la décision"}
        </Button>
      </div>
      {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
