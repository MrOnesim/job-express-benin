import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/api";
import { formatFcfa } from "@/lib/money";
import { APPLICATION_STATUS_LABEL, JOB_TYPE_LABEL, timeAgo } from "@/lib/labels";
import { StatusText, ButtonLink, Card, EmptyState, SectionTitle } from "@/components/ui";
import { ApplicationActions } from "@/components/forms/application-actions";

export const dynamic = "force-dynamic";

export default async function PostingsPage() {
  const session = await requireSession();

  const jobs = await prisma.job.findMany({
    where: { authorId: session.userId },
    orderBy: { createdAt: "desc" },
    include: {
      category: true,
      escrow: { select: { id: true, status: true } },
      applications: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { firstName: true, lastName: true, headline: true, city: true, phone: true } } },
      },
    },
  });

  if (jobs.length === 0) {
    return (
      <EmptyState
        title="Vous n'avez publié aucune annonce"
        description="Publiez votre première offre d'emploi ou mission rémunérée."
        action={<ButtonLink href="/dashboard/post">Publier une annonce</ButtonLink>}
      />
    );
  }

  return (
    <div className="space-y-8">
      <SectionTitle
        title="Mes annonces"
        subtitle="Suivez les candidatures et sélectionnez les meilleurs profils"
        action={<ButtonLink href="/dashboard/post" size="sm">+ Nouvelle annonce</ButtonLink>}
      />

      {jobs.map((job) => (
        <Card key={job.id} className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 bg-stone-50/60 px-5 py-4">
            <div>
              <Link href={`/jobs/${job.slug}`} className="font-bold text-stone-900 hover:text-brand-700">
                {job.title}
              </Link>
              <p className="text-xs text-stone-400">
                {JOB_TYPE_LABEL[job.type]} · {job.category.name} · {job.city} · {timeAgo(job.createdAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {job.escrow ? <StatusText tone="gold">Escrow : {job.escrow.status}</StatusText> : null}
              <StatusText tone={job.status === "PUBLISHED" ? "brand" : "neutral"}>
                {job.status === "PUBLISHED" ? "Active" : job.status === "IN_PROGRESS" ? "En cours" : job.status === "COMPLETED" ? "Terminée" : "Fermée"}
              </StatusText>
            </div>
          </div>

          <div className="divide-y divide-stone-100">
            {job.applications.length === 0 ? (
              <p className="px-5 py-6 text-sm text-stone-400">
                Aucune candidature pour le moment. Partagez le lien de l&apos;annonce pour la booster !
              </p>
            ) : (
              job.applications.map((app) => (
                <div key={app.id} className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-stone-900">
                      {app.user.firstName} {app.user.lastName}
                      {app.user.city ? <span className="ml-2 text-xs font-normal text-stone-400">· {app.user.city}</span> : null}
                    </p>
                    {app.user.headline ? <p className="text-xs text-stone-500">{app.user.headline}</p> : null}
                    {app.proposedBudget ? (
                      <p className="mt-1 text-sm font-bold text-amber-700">
                        Tarif proposé : {formatFcfa(app.proposedBudget)}
                      </p>
                    ) : null}
                    {app.coverLetter ? (
                      <p className="mt-2 whitespace-pre-line rounded-lg bg-stone-50 p-3 text-sm text-stone-600">
                        {app.coverLetter}
                      </p>
                    ) : null}
                    <p className="mt-2 text-xs text-stone-400">
                      Contact : {app.user.phone} · Candidature {timeAgo(app.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <StatusText tone={app.status === "ACCEPTED" ? "brand" : app.status === "REJECTED" ? "danger" : "neutral"}>
                      {APPLICATION_STATUS_LABEL[app.status]}
                    </StatusText>
                    <ApplicationActions
                      applicationId={app.id}
                      status={app.status}
                      jobType={job.type}
                      jobSlug={job.slug}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
