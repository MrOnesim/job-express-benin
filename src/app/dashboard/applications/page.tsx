import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/api";
import { formatFcfa } from "@/lib/money";
import { APPLICATION_STATUS_LABEL, JOB_TYPE_LABEL, timeAgo } from "@/lib/labels";
import { StatusText, ButtonLink, Card, EmptyState, SectionTitle } from "@/components/ui";
import { WithdrawButton } from "@/components/forms/withdraw-button";

export const dynamic = "force-dynamic";

export default async function MyApplicationsPage() {
  const session = await requireSession();

  const applications = await prisma.application.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    include: {
      job: {
        select: { slug: true, title: true, type: true, status: true, city: true, budget: true },
      },
    },
  });

  return (
    <div>
      <SectionTitle title="Mes candidatures" subtitle="Suivez vos postulages et retraits" />
      {applications.length === 0 ? (
        <EmptyState
          title="Aucune candidature"
          description="Trouvez votre prochaine opportunité parmi les annonces actives."
          action={<ButtonLink href="/jobs">Voir les annonces</ButtonLink>}
        />
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <Card key={app.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="min-w-0">
                <Link href={`/jobs/${app.job.slug}`} className="font-bold text-stone-900 hover:text-brand-700">
                  {app.job.title}
                </Link>
                <p className="mt-0.5 text-xs text-stone-400">
                  {JOB_TYPE_LABEL[app.job.type]} · {app.job.city} · {timeAgo(app.createdAt)}
                </p>
                {app.proposedBudget ? (
                  <p className="mt-1 text-sm font-semibold text-amber-700">
                    Mon tarif : {formatFcfa(app.proposedBudget)}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-3">
                <StatusText tone={app.status === "ACCEPTED" ? "brand" : app.status === "REJECTED" ? "danger" : "neutral"}>
                  {APPLICATION_STATUS_LABEL[app.status]}
                </StatusText>
                {app.status === "PENDING" ? <WithdrawButton applicationId={app.id} /> : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
