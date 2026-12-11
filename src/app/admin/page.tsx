import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCheck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/api";
import { formatFcfa } from "@/lib/money";
import {
  APPLICATION_STATUS_LABEL,
  DISPUTE_REASON_LABEL,
  ESCROW_STATUS_LABEL,
  JOB_TYPE_LABEL,
  timeAgo,
} from "@/lib/labels";
import { StatusText, ButtonLink, Card, SectionTitle } from "@/components/ui";
import { ModerationActions } from "@/components/admin/moderation-actions";
import { DisputeResolution } from "@/components/admin/dispute-resolution";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getActiveSession();
  if (!session) redirect("/login?next=/admin");
  if (session.role !== "ADMIN") redirect("/dashboard");

  const [
    usersTotal,
    employersTotal,
    candidatesTotal,
    jobsTotal,
    jobsPublished,
    appsTotal,
    escrows,
    disputes,
    feesEarned,
    latestJobs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: "EMPLOYER" } }),
    prisma.user.count({ where: { role: "CANDIDATE" } }),
    prisma.job.count(),
    prisma.job.count({ where: { status: "PUBLISHED" } }),
    prisma.application.count(),
    prisma.escrowAccount.findMany({
      orderBy: { updatedAt: "desc" },
      include: {
        job: { select: { slug: true, title: true } },
        client: { select: { firstName: true, lastName: true, company: true } },
        worker: { select: { firstName: true, lastName: true } },
      },
    }),
    prisma.escrowAccount.findMany({
      where: { status: "DISPUTED" },
      orderBy: { updatedAt: "asc" },
      include: {
        job: { select: { slug: true, title: true } },
        client: { select: { firstName: true, lastName: true, company: true } },
        worker: { select: { firstName: true, lastName: true } },
      },
    }),
    prisma.transaction.aggregate({
      where: { type: "PLATFORM_FEE", status: "COMPLETED" },
      _sum: { amount: true },
    }),
    prisma.job.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { author: { select: { company: true, firstName: true, lastName: true } }, _count: { select: { applications: true } } },
    }),
  ]);

  const stats = [
    { label: "Utilisateurs", value: usersTotal, sub: `${employersTotal} employeurs · ${candidatesTotal} candidats` },
    { label: "Annonces", value: jobsTotal, sub: `${jobsPublished} actives` },
    { label: "Candidatures", value: appsTotal, sub: "toutes annonces" },
    { label: "Commissions encaissées", value: formatFcfa(feesEarned._sum.amount ?? 0), sub: `${escrows.length} escrow(s) suivis` },
  ];

  return (
    <main className="container-page py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-stone-900">Administration</h1>
          <p className="mt-1 text-sm text-stone-500">Modération, litiges et santé de la place de marché.</p>
        </div>
        <ButtonLink href="/" variant="outline" size="sm">← Retour au site</ButtonLink>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">{s.label}</p>
            <p className="mt-2 text-2xl font-extrabold text-stone-900">{s.value}</p>
            <p className="text-xs text-stone-400">{s.sub}</p>
          </Card>
        ))}
      </div>

      {/* Litiges */}
      <section className="mt-10">
        <SectionTitle title={`Litiges à arbitrer (${disputes.length})`} subtitle="Décision : payer le prestataire ou rembourser le client" />
        {disputes.length === 0 ? (
          <Card className="flex items-center gap-2 p-6 text-sm text-stone-500">
            <CheckCheck className="h-5 w-5 text-brand-600" />
            Aucun litige ouvert — la plateforme est sereine.
          </Card>
        ) : (
          <div className="space-y-4">
            {disputes.map((d) => (
              <Card key={d.id} className="border-red-200 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link href={`/jobs/${d.job.slug}`} className="font-bold text-stone-900 hover:text-brand-700">
                      {d.job.title}
                    </Link>
                    <p className="text-xs text-stone-400">
                      Client : {d.client.company ?? `${d.client.firstName} ${d.client.lastName}`} ·
                      Prestataire : {d.worker.firstName} {d.worker.lastName}
                    </p>
                  </div>
                  <StatusText tone="danger">{formatFcfa(d.amount)} en jeu</StatusText>
                </div>
                <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
                  <strong>{DISPUTE_REASON_LABEL[d.disputeReason ?? "OTHER"]}</strong> — {d.disputeDescription}
                </p>
                <div className="mt-4">
                  <DisputeResolution escrowId={d.id} />
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Séquestres */}
      <section className="mt-10">
        <SectionTitle title="Derniers séquestres" />
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-stone-100 text-xs uppercase tracking-wide text-stone-400">
                <th className="px-5 py-3">Mission</th>
                <th className="px-5 py-3">Montant</th>
                <th className="px-5 py-3">Statut</th>
                <th className="px-5 py-3">MAJ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {escrows.map((e) => (
                <tr key={e.id} className="hover:bg-stone-50/60">
                  <td className="px-5 py-3">
                    <Link href={`/jobs/${e.job.slug}`} className="font-medium text-stone-800 hover:text-brand-700">
                      {e.job.title}
                    </Link>
                  </td>
                  <td className="px-5 py-3 font-semibold">{formatFcfa(e.amount)}</td>
                  <td className="px-5 py-3">
                    <StatusText tone={e.status === "FUNDED" || e.status === "RELEASED" ? "brand" : e.status === "DISPUTED" ? "danger" : "neutral"}>
                      {ESCROW_STATUS_LABEL[e.status]}
                    </StatusText>
                  </td>
                  <td className="px-5 py-3 text-stone-400">{timeAgo(e.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </section>

      {/* Modération des annonces */}
      <section className="mt-10">
        <SectionTitle title="Modération des annonces" subtitle="À la une / fermer une annonce" />
        <div className="space-y-3">
          {latestJobs.map((j) => (
            <Card key={j.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <Link href={`/jobs/${j.slug}`} className="font-semibold text-stone-900 hover:text-brand-700">
                  {j.title}
                </Link>
                <p className="text-xs text-stone-400">
                  {JOB_TYPE_LABEL[j.type]} · {j.author.company ?? `${j.author.firstName} ${j.author.lastName}`} ·{" "}
                  {j._count.applications} candidature(s) · {timeAgo(j.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusText tone={j.status === "PUBLISHED" ? "brand" : "neutral"}>{j.status}</StatusText>
                <ModerationActions jobId={j.id} status={j.status} featured={j.featured} />
              </div>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
