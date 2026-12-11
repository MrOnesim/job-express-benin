"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Alert, Button, Input, Label, Textarea } from "@/components/ui";
import { formatFcfa } from "@/lib/money";

export function ApplyForm({
  jobId,
  type,
  budget,
}: {
  jobId: string;
  type: "OFFER" | "MISSION";
  budget?: number;
}) {
  const router = useRouter();
  const [coverLetter, setCoverLetter] = useState("");
  const [proposedBudget, setProposedBudget] = useState(budget ? String(budget) : "");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/jobs/${jobId}/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coverLetter,
          ...(type === "MISSION" && proposedBudget ? { proposedBudget: Number(proposedBudget) } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Une erreur est survenue");
      } else {
        setSuccess(true);
        router.refresh();
      }
    } catch {
      setError("Impossible de contacter le serveur");
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return <Alert tone="success">Candidature envoyée ! Suivez son statut dans « Mes candidatures ».</Alert>;
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? <Alert>{error}</Alert> : null}

      {type === "MISSION" && (
        <div>
          <Label htmlFor="proposedBudget" hint={`budget client : ${budget ? formatFcfa(budget) : "n/c"}`}>
            Votre tarif (FCFA)
          </Label>
          <Input
            id="proposedBudget"
            type="number"
            min={500}
            step={500}
            value={proposedBudget}
            onChange={(e) => setProposedBudget(e.target.value)}
            placeholder="25000"
            required
          />
        </div>
      )}

      <div>
        <Label htmlFor="coverLetter">
          {type === "MISSION" ? "Votre approche de la mission" : "Message de motivation"}
        </Label>
        <Textarea
          id="coverLetter"
          value={coverLetter}
          onChange={(e) => setCoverLetter(e.target.value)}
          placeholder={
            type === "MISSION"
              ? "Expliquez en quelques lignes comment vous allez réaliser la mission, votre disponibilité…"
              : "Parlez de votre expérience pertinente pour ce poste…"
          }
          required
        />
      </div>

      <Button type="submit" disabled={loading} className="w-full">
        <Send className="h-4 w-4" />
        {loading ? "Envoi…" : "Envoyer ma candidature"}
      </Button>
    </form>
  );
}
