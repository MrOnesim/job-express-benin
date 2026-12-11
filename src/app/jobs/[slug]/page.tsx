import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  BadgeCheck,
  Banknote,
  Building2,
  CalendarClock,
  Eye,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/api";
import { CategoryIcon } from "@/components/category-icon";
import { formatFcfa, formatSalary } from "@/lib/money";
import {
  APPLICATION_STATUS_LABEL,
  CONTRACT_TYPE_LABEL,
  DISPUTE_REASON_LABEL,
  ESCROW_STATUS_LABEL,
  EXPERIENCE_LABEL,
  JOB_TYPE_LABEL,
  PROVIDER_LABEL,
  formatDate,
  timeAgo,
} from "@/lib/labels";
import { StatusText, Card } from "@/components/ui";
import { ApplyForm } from "@/components/forms/apply-form";
import { ViewTracker } from "@/components/view-tracker";

export const dynamic = "force-dynamic";

/** Chaque annonce a son propre titre / description / OpenGraph. */
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const job = await prisma.job.findUnique({
    where: { slug: params.slug },
    select: { title: true, description: true, type: true, city: true, salaryMin: true, budget: true },
  });

  if (!job) return { title: "Annonce introuvable" };

  const description = job.description.replace(/\s+/g, " ").slice(0, 160).trim();
  const salary = job.type === "MISSION"
    ? `${formatFcfa(job.budget ?? 0)} de budget`
    : formatSalary(job.salaryMin, null);

  return {
    title: `${job.title} — ${job.city}`,
    description,
    openGraph: {
      title: `${job.title} — ${job.city} | Job Express Bénin`,
      description: `${description} · ${salary}`,
      type: "article",
    },
  };
}

export default async function JobDetailPage({ params }: { params: { slug: string } }) {
  const job = await prisma.job.findUnique({
    where: { slug: params.slug },
    include: {
      category: true,
      author: { select: { id: true, company: true, firstName: true, lastName: true, city: true, headline: true } },
      escrow: true,
      _count: { select: { applications: true } },
    },
  });

  if (!job || job.status === "CLOSED") notFound();

  const session = await getActiveSession();
  const isAuthor = session?.userId === job.authorId;

  let myApplication: { status: string; id: string } | null = null;
  if (session && !isAuthor) {
    const app = await prisma.application.findUnique({
      where: { jobId_userId: { jobId: job.id, userId: session.userId } },
      select: { id: true, status: true },
    });
    myApplication = app;
  }

  const isMission = job.type === "MISSION";
  const employerName = job.author.company ?? `${job.author.firstName} ${job.author.lastName}`;

  return (
    <main className="container-page py-10">
      <ViewTracker jobId={job.id} />

      {/* Fil d'ariane */}
      <nav className="mb-6 text-sm text-stone-400" aria-label="Fil d'ariane">
        <Link href="/jobs" className="hover:text-brand-700">Annonces</Link>
        <span className="mx-2">/</span>
        <span className="font-medium text-stone-600">{job.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Colonne principale */}
        <div>
          <Card className="p-7">
            <div className="flex flex-wrap items-center gap-2">
              <StatusText tone={isMission ? "gold" : "brand"}>{JOB_TYPE_LABEL[job.type]}</StatusText>
              <StatusText>
                <CategoryIcon name={job.category.icon} className="h-3 w-3" />
                {job.category.name}
              </StatusText>
              {job.status === "IN_PROGRESS" && <StatusText tone="info">Intervenant sélectionné</StatusText>}
              {job.status === "COMPLETED" && <StatusText tone="brand">Mission terminée</StatusText>}
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-stone-900">{job.title}</h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-stone-500">
              <span className="inline-flex items-center gap-1.5 font-medium text-stone-700">
                <Building2 className="h-4 w-4 text-brand-600" />
                {employerName}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" /> {job.city}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-4 w-4" /> {job.viewsCount} vue{job.viewsCount > 1 ? "s" : ""}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" /> {job._count.applications} candidature{job._count.applications > 1 ? "s" : ""}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="h-4 w-4" /> Publiée {timeAgo(job.createdAt)}
              </span>
            </div>

            {/* Rémunération */}
            <div className="mt-6 flex flex-wrap gap-3">
              {isMission ? (
                <div className="rounded-lg bg-gold-500/10 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">Budget mission</p>
                  <p className="text-xl font-extrabold text-stone-900">{formatFcfa(job.budget ?? 0)}</p>
                  <p className="text-xs text-amber-700">payé via mobile money, fonds bloqués</p>
                </div>
              ) : (
                <div className="rounded-lg bg-brand-50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Salaire mensuel</p>
                  <p className="text-xl font-extrabold text-stone-900">
                    {formatSalary(job.salaryMin, job.salaryMax)}
                  </p>
                </div>
              )}
              {job.contractType && (
                <div className="rounded-lg bg-stone-100 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Contrat</p>
                  <p className="font-bold text-stone-800">{CONTRACT_TYPE_LABEL[job.contractType]}</p>
                </div>
              )}
              {job.experienceLevel && (
                <div className="rounded-lg bg-stone-100 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Expérience</p>
                  <p className="font-bold text-stone-800">{EXPERIENCE_LABEL[job.experienceLevel]}</p>
                </div>
              )}
              {job.deadline && (
                <div className="rounded-lg bg-stone-100 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Date limite</p>
                  <p className="font-bold text-stone-800">{formatDate(job.deadline)}</p>
                </div>
              )}
            </div>

            <hr className="my-7 border-stone-100" />

            <section>
              <h2 className="text-lg font-bold text-stone-900">Description du poste</h2>
              <div className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-stone-600">
                {job.description}
              </div>
            </section>

            {job.requirements ? (
              <section className="mt-7">
                <h2 className="text-lg font-bold text-stone-900">Profil recherché</h2>
                <div className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-stone-600">
                  {job.requirements}
                </div>
              </section>
            ) : null}
          </Card>

          {/* Statut escrow (visible si connecté et concerné) */}
          {job.escrow && (isAuthor || session?.userId === job.escrow.workerId || session?.role === "ADMIN") && (
            <Card className="mt-6 p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-bold text-stone-900">Suivi du paiement séquestré</h2>
                <StatusText tone={job.escrow.status === "FUNDED" ? "brand" : job.escrow.status === "DISPUTED" ? "danger" : "neutral"}>
                  {ESCROW_STATUS_LABEL[job.escrow.status]}
                </StatusText>
              </div>
              <dl className="mt-4 grid gap-3 break-words text-sm sm:grid-cols-2">
                <div><dt className="text-stone-400">Montant bloqué</dt><dd className="font-semibold">{formatFcfa(job.escrow.amount)}</dd></div>
                {job.escrow.provider && (
                  <div><dt className="text-stone-400">Moyen de paiement</dt><dd className="font-semibold">{PROVIDER_LABEL[job.escrow.provider]}</dd></div>
                )}
                {job.escrow.status === "DISPUTED" && job.escrow.disputeReason && (
                  <div className="sm:col-span-2">
                    <dt className="text-stone-400">Motif du litige</dt>
                    <dd className="font-semibold text-red-700">
                      {DISPUTE_REASON_LABEL[job.escrow.disputeReason]} — {job.escrow.disputeDescription}
                    </dd>
                  </div>
                )}
              </dl>
              {isMission && (
                <Link href="/dashboard/missions" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                  Gérer dans mon espace <span aria-hidden>→</span>
                </Link>
              )}
            </Card>
          )}
        </div>

        {/* Colonne latérale : candidature */}
        <aside className="space-y-5 lg:sticky lg:top-20 h-fit">
          {!session ? (
            <Card className="p-6 text-center">
              <ShieldCheck className="mx-auto h-8 w-8 text-brand-600" />
              <p className="mt-3 font-bold text-stone-900">Candidature en 1 minute</p>
              <p className="mt-1 text-sm text-stone-500">Connectez-vous pour postuler à cette annonce.</p>
              <div className="mt-5 flex flex-col gap-2">
                <Link
                  href={`/login?next=/jobs/${job.slug}`}
                  className="rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Se connecter
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg border border-stone-300 py-2.5 text-sm font-semibold text-stone-700 hover:border-brand-500"
                >
                  Créer un compte
                </Link>
              </div>
            </Card>
          ) : isAuthor ? (
            <Card className="p-6">
              <p className="font-bold text-stone-900">Votre annonce</p>
              <p className="mt-1 text-sm text-stone-500">
                Retrouvez et gérez les {job._count.applications} candidature(s) reçues depuis votre espace.
              </p>
              <Link
                href="/dashboard/postings"
                className="mt-4 block rounded-lg bg-brand-600 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand-700"
              >
                Gérer les candidatures
              </Link>
            </Card>
          ) : myApplication ? (
            <Card className="p-6 text-center">
              <p className="flex items-center justify-center gap-1.5 font-bold text-stone-900">
                <BadgeCheck className="h-5 w-5 text-brand-600" />
                Candidature envoyée
              </p>
              <p className="mt-1 text-sm text-stone-500">
                Statut : <StatusText tone={myApplication.status === "ACCEPTED" ? "brand" : "neutral"}>
                  {APPLICATION_STATUS_LABEL[myApplication.status]}
                </StatusText>
              </p>
              <Link href="/dashboard/applications" className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:underline">
                Voir mes candidatures
              </Link>
            </Card>
          ) : job.status === "PUBLISHED" ? (
            <Card className="p-6">
              <h2 className="font-bold text-stone-900">Postuler à cette annonce</h2>
              <ApplyForm
                jobId={job.id}
                type={job.type}
                budget={job.budget ?? undefined}
              />
            </Card>
          ) : (
            <Card className="p-6 text-center">
              <GraduationCap className="mx-auto h-8 w-8 text-stone-300" />
              <p className="mt-3 font-bold text-stone-700">Recrutement en cours</p>
              <p className="mt-1 text-sm text-stone-500">Cette annonce n&apos;accepte plus de nouvelles candidatures.</p>
            </Card>
          )}

          {isMission && (
            <Card className="bg-brand-950 p-6 !shadow-none">
              <Banknote className="h-7 w-7 text-gold-500" />
              <p className="mt-3 text-sm font-bold text-white">Paiement garanti par séquestre</p>
              <p className="mt-2 text-sm text-stone-300">
                Le client bloque {formatFcfa(job.budget ?? 0)} sur la plateforme avant le
                démarrage. Vous êtes payé dès la validation du travail.
              </p>
            </Card>
          )}
        </aside>
      </div>
    </main>
  );
}
