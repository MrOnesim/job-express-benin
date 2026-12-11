"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  CheckCheck,
  Star,
} from "lucide-react";
import { Alert, Button, Card, Input, Label, Select } from "@/components/ui";
import { formatFcfa } from "@/lib/money";
import { PROVIDER_LABEL } from "@/lib/labels";

type EscrowStatus = "CREATED" | "FUNDED" | "DISPUTED" | "RELEASED" | "REFUNDED";
type Provider = "MTN_MONEY" | "MOOV_MONEY" | "CELTIIS_CASH";

export function EscrowActions({
  jobId,
  escrowStatus,
  isClient,
  amount,
  provider,
  reference,
}: {
  jobId: string;
  escrowStatus: EscrowStatus;
  isClient: boolean;
  amount: number;
  provider?: Provider | null;
  reference?: string | null;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"IDLE" | "FUND" | "CONFIRM" | "DISPUTE" | "RATE">("IDLE");
  const [phone, setPhone] = useState("");
  const [prov, setProv] = useState<Provider>("MTN_MONEY");
  const [pendingRef, setPendingRef] = useState<string | null>(reference ?? null);
  const [disputeReason, setDisputeReason] = useState("WORK_NOT_DELIVERED");
  const [disputeText, setDisputeText] = useState("");
  const [score, setScore] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function call(path: string, body: unknown) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Action impossible");
        return null;
      }
      router.refresh();
      return data;
    } catch {
      setError("Erreur réseau");
      return null;
    } finally {
      setLoading(false);
    }
  }

  /* ---------------------------- CLIENT : financer --------------------------- */
  async function fund() {
    const data = await call(`/api/escrow/${jobId}/fund`, { provider: prov, phone });
    if (data) {
      setPendingRef(data.reference);
      setInfo(
        `Demande envoyée à ${PROVIDER_LABEL[prov]} : composez le code USSD indiqué sur votre téléphone puis validez ci-dessous. (Réf. ${data.reference})`
      );
      setMode("CONFIRM");
    }
  }

  async function confirmPayment() {
    const data = await call(`/api/escrow/${jobId}/confirm`, { reference: pendingRef });
    if (data) {
      setInfo("Paiement confirmé ✅ Les fonds sont bloqués sur la plateforme.");
      setMode("IDLE");
    }
  }

  /* --------------------------- CLIENT : libérer ---------------------------- */
  async function release() {
    if (
      !window.confirm(
        `Libérer ${formatFcfa(amount)} (net prestataire) ? Cette action valide le travail et est définitive.`
      )
    )
      return;
    const data = await call(`/api/escrow/${jobId}/release`, {});
    if (data) {
      setInfo("Paiement libéré au prestataire ✅");
      setMode("IDLE");
    }
  }

  /* ----------------------------- Litige ------------------------------------ */
  async function openDispute() {
    const data = await call(`/api/escrow/${jobId}/dispute`, {
      reason: disputeReason,
      description: disputeText,
    });
    if (data) {
      setInfo("Litige enregistré. Notre équipe va arbitrer.");
      setMode("IDLE");
    }
  }

  /* ----------------------------- Noter ------------------------------------- */
  async function rate() {
    const data = await call(`/api/ratings`, { jobId, score, comment });
    if (data) {
      setInfo("Merci pour votre évaluation !");
      setMode("IDLE");
    }
  }

  const ratedHint = info;

  /* --------------------------- Rendu selon état ---------------------------- */
  if (escrowStatus === "RELEASED" || escrowStatus === "REFUNDED") {
    return (
      <div>
        {ratedHint ? <Alert tone="success">{ratedHint}</Alert> : null}
        {escrowStatus === "RELEASED" ? (
          mode === "RATE" ? (
            <Card className="border-brand-200 p-4">
              <p className="mb-3 text-sm font-bold text-stone-800">Évaluer l&apos;autre partie</p>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setScore(n)}
                    aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
                    className="p-1"
                  >
                    <Star
                      className={
                        "h-7 w-7 transition " +
                        (n <= score ? "fill-gold-500 text-gold-500" : "text-stone-300")
                      }
                    />
                  </button>
                ))}
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Commentaire (optionnel)…"
                className="input mt-3"
                rows={2}
              />
              <Button size="sm" className="mt-3" onClick={rate} disabled={loading}>
                Envoyer l&apos;évaluation
              </Button>
            </Card>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setMode("RATE")}>
              <Star className="h-4 w-4" /> Évaluer la collaboration
            </Button>
          )
        ) : null}
      </div>
    );
  }

  if (escrowStatus === "DISPUTED") {
    return <Alert tone="info">Litige en cours d&apos;arbitrage par l&apos;équipe de modération.</Alert>;
  }

  if (!isClient) {
    return escrowStatus === "FUNDED" ? (
      <Alert tone="success">
        <BadgeCheck className="mr-1 inline h-4 w-4" />
        Fonds sécurisés sur la plateforme — vous pouvez démarrer le travail sereinement.
      </Alert>
    ) : (
      <Alert tone="info">En attente du blocage des fonds par le client…</Alert>
    );
  }

  /* Client uniquement */
  return (
    <div className="space-y-3">
      {error ? <Alert>{error}</Alert> : null}
      {ratedHint && escrowStatus !== "CREATED" ? <Alert tone="success">{ratedHint}</Alert> : null}

      {escrowStatus === "CREATED" && mode === "IDLE" && (
        <Button onClick={() => setMode("FUND")}>
          <Banknote className="h-4 w-4" />
          Bloquer {formatFcfa(amount)} via mobile money
        </Button>
      )}

      {mode === "FUND" && (
        <Card className="space-y-4 p-5">
          <div>
            <Label htmlFor="escrow-provider">Opérateur mobile money</Label>
            <Select id="escrow-provider" value={prov} onChange={(e) => setProv(e.target.value as Provider)}>
              <option value="MTN_MONEY">MTN MoMo</option>
              <option value="MOOV_MONEY">Moov Money</option>
              <option value="CELTIIS_CASH">Celtiis Cash</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="escrow-phone">Numéro à débiter</Label>
            <Input
              id="escrow-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+229 97 00 00 00"
            />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={fund} disabled={loading || phone.length < 8}>
              {loading ? "Envoi…" : `Débiter ${formatFcfa(amount)}`}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setMode("IDLE")} disabled={loading}>
              Annuler
            </Button>
          </div>
        </Card>
      )}

      {(mode === "CONFIRM" || (escrowStatus === "CREATED" && pendingRef)) && (
        <Card className="border-amber-300 bg-amber-50 p-5">
          <p className="text-sm font-bold text-amber-900">Étape 2 — validation du paiement</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-amber-800">
            <li>Composez le code USSD reçu (ex. *880*4#) ou validez la notification sur votre téléphone.</li>
            <li>Entrez votre code PIN mobile money.</li>
            <li>Cliquez sur « J&apos;ai payé » pour finaliser le blocage.</li>
          </ol>
          {pendingRef ? <p className="mt-2 text-xs text-amber-700">Référence : {pendingRef}</p> : null}
          <Button size="sm" className="mt-3" onClick={confirmPayment} disabled={loading}>
            <CheckCheck className="h-4 w-4" />
            {loading ? "Vérification…" : "J'ai payé — bloquer les fonds"}
          </Button>
        </Card>
      )}

      {escrowStatus === "FUNDED" && mode === "IDLE" && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={release} disabled={loading}>
            <CheckCheck className="h-4 w-4" />
            Valider et payer le prestataire
          </Button>
          <Button variant="outline" onClick={() => setMode("DISPUTE")}>
            <AlertTriangle className="h-4 w-4" />
            Ouvrir un litige
          </Button>
        </div>
      )}

      {mode === "DISPUTE" && (
        <Card className="border-red-200 p-5">
          <div>
            <Label htmlFor="dispute-reason">Motif</Label>
            <Select id="dispute-reason" value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)}>
              <option value="WORK_NOT_DELIVERED">Travail non livré</option>
              <option value="POOR_QUALITY">Qualité insuffisante</option>
              <option value="SCOPE_CHANGE">Changement de périmètre</option>
              <option value="COMMUNICATION">Problème de communication</option>
              <option value="OTHER">Autre motif</option>
            </Select>
          </div>
          <div className="mt-3">
            <Label htmlFor="dispute-text">Décrivez précisément le problème</Label>
            <textarea
              id="dispute-text"
              className="input"
              rows={3}
              value={disputeText}
              onChange={(e) => setDisputeText(e.target.value)}
              minLength={20}
            />
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="danger" onClick={openDispute} disabled={loading || disputeText.length < 20}>
              Signaler le litige
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setMode("IDLE")}>
              Annuler
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}

