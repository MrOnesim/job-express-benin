import Link from "next/link";
import { Banknote, CheckCheck, Clock, FileStack, Send, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/api";
import { formatFcfa } from "@/lib/money";
import { APPLICATION_STATUS_LABEL, JOB_TYPE_LABEL, timeAgo } from "@/lib/labels";
import { StatusText, ButtonLink, Card, EmptyState, SectionTitle } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function DashboardHome() {
  const session = await requireSession();

  const [myJobs, myApplications, escrowsAsClient, escrowsAsWorker, earnings, jobsTotal, applicationsTotal] = await Promise.all([
    prisma.job.findMany({
      where: { authorId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { _count: { select: { applications: true } } },
    }),
    prisma.application.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { job: { select: { slug: true, title: true, type: true } } },
    }),
    prisma.escrowAccount.findMany({
      where: { clientId: session.userId },
      orderBy: { updatedAt: "desc" },
      take: 4,
      include: { job: { select: { slug: true, title: true } } },
    }),
    prisma.escrowAccount.findMany({
      where: { workerId: session.userId },
      orderBy: { updatedAt: "desc" },
      take: 4,
      include: { job: { select: { slug: true, title: true } } },
    }),
    prisma.transaction.aggregate({
      where: { userId: session.userId, type: "ESCROW_RELEASE", status: "COMPLETED" },
      _sum: { amount: true },
    }),
    // Les listes ci-dessus sont tronquées : les KPI doivent compter en base.
    prisma.job.count({ where: { authorId: session.userId } }),
    prisma.application.count({ where: { userId: session.userId } }),
  ]);

  const pendingFunding = escrowsAsClient.filter((e) => e.status === "CREATED").length;
  const pendingRelease = escrowsAsClient.filter((e) => e.status === "FUNDED").length;
  const activeAsWorker = escrowsAsWorker.filter((e) => e.status === "FUNDED" || e.status === "CREATED");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-stone-900">
          Bonjour {session.name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Voici l&apos;état de votre activité sur Job Express Bénin.
        </p>
      </div>

      {/* Stats rapides */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-5">
          <FileStack className="h-5 w-5 text-brand-600" />
          <p className="mt-3 text-2xl font-extrabold">{jobsTotal}</p>
          <p className="text-xs text-stone-500">Annonces publiées</p>
        </Card>
        <Card className="p-5">
          <Send className="h-5 w-5 text-brand-600" />
          <p className="mt-3 text-2xl font-extrabold">{applicationsTotal}</p>
          <p className="text-xs text-stone-500">Candidatures envoyées</p>
        </Card>
        <Card className="p-5">
          <Clock className="h-5 w-5 text-amber-500" />
          <p className="mt-3 text-2xl font-extrabold">{pendingFunding + pendingRelease}</p>
          <p className="text-xs text-stone-500">Actions escrow en attente</p>
        </Card>
        <Card className="p-5">
          <TrendingUp className="h-5 w-5 text-brand-600" />
          <p className="mt-3 break-words text-lg font-extrabold sm:text-2xl">
            {formatFcfa(earnings._sum.amount ?? 0)}
          </p>
          <p className="text-xs text-stone-500">Gains missions encaissés</p>
        </Card>
      </div>

      {/* Rappels escrow */}
      {pendingFunding > 0 && (
        <Card className="border-amber-300 bg-amber-50 p-5">
          <p className="flex items-center gap-2 font-bold text-amber-900">
            <Banknote className="h-5 w-5 shrink-0" />
            {pendingFunding} mission(s) attendent le blocage des fonds
          </p>
          <p className="mt-1 text-sm text-amber-800">
            Le prestataire ne démarre qu&apos;une fois le paiement séquestré.{" "}
            <Link href="/dashboard/missions" className="font-semibold underline">
              Financer maintenant
            </Link>
          </p>
        </Card>
      )}
      {pendingRelease > 0 && (
        <Card className="border-brand-300 bg-brand-50 p-5">
          <p className="flex items-center gap-2 font-bold text-brand-900">
            <CheckCheck className="h-5 w-5 shrink-0" />
            {pendingRelease} mission(s) avec travail à valider
          </p>
          <p className="mt-1 text-sm text-brand-800">
            Validez pour libérer le paiement du prestataire.{" "}
            <Link href="/dashboard/missions" className="font-semibold underline">
              Libérer les fonds
            </Link>
          </p>
        </Card>
      )}

      {/* Mes annonces */}
      <section>
        <SectionTitle
          title="Mes dernières annonces"
          action={<ButtonLink href="/dashboard/postings" variant="outline" size="sm">Tout voir</ButtonLink>}
        />
        {myJobs.length === 0 ? (
          <EmptyState
            title="Vous n'avez publié aucune annonce"
            description="Publiez une offre d'emploi ou une mission rémunérée pour recevoir des candidatures."
            action={<ButtonLink href="/dashboard/post" size="sm">Publier une annonce</ButtonLink>}
          />
        ) : (
          <div className="space-y-3">
            {myJobs.map((j) => (
              <Card key={j.id} className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <Link href={`/jobs/${j.slug}`} className="block truncate font-semibold text-stone-900 hover:text-brand-700">
                    {j.title}
                  </Link>
                  <p className="text-xs text-stone-400">
                    {JOB_TYPE_LABEL[j.type]} · {j._count.applications} candidature(s) · {timeAgo(j.createdAt)}
                  </p>
                </div>
                <StatusText tone={j.status === "PUBLISHED" ? "brand" : "neutral"}>{j.status}</StatusText>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Mes candidatures */}
      <section>
        <SectionTitle
          title="Mes dernières candidatures"
          action={<ButtonLink href="/dashboard/applications" variant="outline" size="sm">Tout voir</ButtonLink>}
        />
        {myApplications.length === 0 ? (
          <EmptyState
            title="Aucune candidature envoyée"
            description="Parcourez les annonces et candidatez en un clic."
            action={<ButtonLink href="/jobs" size="sm">Voir les annonces</ButtonLink>}
          />
        ) : (
          <div className="space-y-3">
            {myApplications.map((a) => (
              <Card key={a.id} className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <Link href={`/jobs/${a.job.slug}`} className="block truncate font-semibold text-stone-900 hover:text-brand-700">
                    {a.job.title}
                  </Link>
                  <p className="text-xs text-stone-400">{JOB_TYPE_LABEL[a.job.type]} · {timeAgo(a.createdAt)}</p>
                </div>
                <StatusText tone={a.status === "ACCEPTED" ? "brand" : a.status === "REJECTED" ? "danger" : "neutral"}>
                  {APPLICATION_STATUS_LABEL[a.status]}
                </StatusText>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Missions en cours comme prestataire */}
      {activeAsWorker.length > 0 && (
        <section>
          <SectionTitle title="Missions où je suis prestataire" />
          <div className="space-y-3">
            {activeAsWorker.map((e) => (
              <Card key={e.id} className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0">
                  <Link href={`/jobs/${e.job.slug}`} className="block truncate font-semibold text-stone-900 hover:text-brand-700">
                    {e.job.title}
                  </Link>
                  <p className="text-xs text-stone-400">
                    {formatFcfa(e.workerAmount)} nets à la validation · {timeAgo(e.updatedAt)}
                  </p>
                </div>
                <StatusText tone={e.status === "FUNDED" ? "brand" : "neutral"}>
                  <Banknote className="h-3 w-3" />
                  {e.status === "FUNDED" ? "Fonds sécurisés" : "En attente de financement"}
                </StatusText>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
