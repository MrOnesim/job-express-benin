"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star, StarOff, Lock } from "lucide-react";
import { Button } from "@/components/ui";

export function ModerationActions({
  jobId,
  status,
  featured,
}: {
  jobId: string;
  status: string;
  featured: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function patch(body: Record<string, unknown>) {
    setLoading(true);
    try {
      await fetch(`/api/admin/jobs/${jobId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex gap-2">
      {status === "PUBLISHED" ? (
        <>
          <Button
            size="sm"
            variant="outline"
            onClick={() => patch({ featured: !featured })}
            disabled={loading}
            title="À la une"
            aria-label={featured ? "Retirer des annonces à la une" : "Mettre l'annonce à la une"}
          >
            {featured ? <StarOff className="h-4 w-4" /> : <Star className="h-4 w-4" />}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => patch({ status: "CLOSED" })}
            disabled={loading}
            title="Fermer"
            aria-label="Fermer l'annonce"
          >
            <Lock className="h-4 w-4" />
          </Button>
        </>
      ) : (
        <Button size="sm" variant="outline" onClick={() => patch({ status: "PUBLISHED" })} disabled={loading}>
          Réactiver
        </Button>
      )}
    </div>
  );
}
