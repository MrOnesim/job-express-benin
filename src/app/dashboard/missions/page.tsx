import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/api";
import { formatFcfa } from "@/lib/money";
import { DISPUTE_REASON_LABEL, ESCROW_STATUS_LABEL, PROVIDER_LABEL, timeAgo } from "@/lib/labels";
import { StatusText, ButtonLink, Card, EmptyState, SectionTitle } from "@/components/ui";
import { EscrowActions } from "@/components/forms/escrow-actions";

export const dynamic = "force-dynamic";

export default async function MissionsPage() {
  const session = await requireSession();

  const escrows = await prisma.escrowAccount.findMany({
    where: { OR: [{ clientId: session.userId }, { workerId: session.userId }] },
    orderBy: { updatedAt: "desc" },
    include: {
      job: { select: { slug: true, title: true, status: true } },
      client: { select: { id: true, firstName: true, lastName: true, company: true } },
      worker: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  return (
    <div>
      <SectionTitle
        title="Missions & paiements"
        subtitle="Suivi complet du séquestre : financement, validation, litiges et évaluations"
      />

      {escrows.length === 0 ? (
        <EmptyState
          title="Aucune mission en cours"
          description="Les paiements séquestrés apparaissent ici dès qu'un prestataire est sélectionné sur l'une de vos missions."
          action={<ButtonLink href="/dashboard/postings">Voir mes annonces</ButtonLink>}
        />
      ) : (
        <div className="space-y-5">
          {escrows.map((e) => {
            const isClient = e.clientId === session.userId;
            const otherParty = isClient
              ? `${e.worker.firstName} ${e.worker.lastName}`
              : e.client.company ?? `${e.client.firstName} ${e.client.lastName}`;

            return (
              <Card key={e.id} className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/jobs/${e.job.slug}`} className="font-bold text-stone-900 hover:text-brand-700">
                      {e.job.title}
                    </Link>
                    <p className="mt-0.5 text-sm text-stone-500">
                      {isClient ? "Prestataire : " : "Client : "}
                      <span className="font-medium text-stone-700">{otherParty}</span>
                    </p>
                  </div>
                  <StatusText
                    tone={
                      e.status === "FUNDED" ? "brand" : e.status === "DISPUTED" ? "danger" : e.status === "RELEASED" ? "brand" : e.status === "REFUNDED" ? "info" : "neutral"
                    }
                  >
                    {ESCROW_STATUS_LABEL[e.status]}
                  </StatusText>
                </div>

                <dl className="mt-4 grid gap-4 rounded-xl bg-stone-50 p-4 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-stone-400">Montant bloqué</dt>
                    <dd className="mt-0.5 font-bold text-stone-900">{formatFcfa(e.amount)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-stone-400">
                      {isClient ? "Vous récupérez si annulée" : "Vous recevrez (net)"}
                    </dt>
                    <dd className="mt-0.5 font-bold text-brand-700">
                      {formatFcfa(isClient ? e.amount : e.workerAmount)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-stone-400">Commission (10 %)</dt>
                    <dd className="mt-0.5 font-semibold text-stone-600">{formatFcfa(e.fee)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-stone-400">Paiement</dt>
                    <dd className="mt-0.5 font-semibold text-stone-600">
                      {e.provider ? PROVIDER_LABEL[e.provider] : "—"}
                    </dd>
                  </div>
                </dl>

                {e.status === "DISPUTED" && e.disputeReason ? (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm">
                    <p className="font-bold text-red-800">
                      Litige ouvert : {DISPUTE_REASON_LABEL[e.disputeReason]}
                    </p>
                    <p className="mt-1 text-red-700">{e.disputeDescription}</p>
                    <p className="mt-2 text-xs text-red-500">
                      Un administrateur va arbitrer. Dernière mise à jour {timeAgo(e.updatedAt)}.
                    </p>
                  </div>
                ) : null}

                <div className="mt-5">
                  <EscrowActions
                    jobId={e.jobId}
                    escrowStatus={e.status}
                    isClient={isClient}
                    amount={e.amount}
                    provider={e.provider}
                    reference={e.reference}
                  />
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
