import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Building2,
  ClipboardCheck,
  Handshake,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Badge, ButtonLink, Card, SectionTitle } from "@/components/ui";
import { CategoryIcon } from "@/components/category-icon";
import { JobCard } from "@/components/job-card";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [jobsCount, offersCount, missionsCount, usersCount, categories, latestMissions, latestOffers] =
    await Promise.all([
      prisma.job.count({ where: { status: "PUBLISHED" } }),
      prisma.job.count({ where: { status: "PUBLISHED", type: "OFFER" } }),
      prisma.job.count({ where: { status: "PUBLISHED", type: "MISSION" } }),
      prisma.user.count(),
      prisma.category.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { jobs: { where: { status: "PUBLISHED" } } } } } }),
      prisma.job.findMany({
        where: { type: "MISSION", status: "PUBLISHED" },
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
        take: 3,
        include: { category: true, author: { select: { company: true, firstName: true, lastName: true } } },
      }),
      prisma.job.findMany({
        where: { type: "OFFER", status: "PUBLISHED" },
        orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
        take: 3,
        include: { category: true, author: { select: { company: true, firstName: true, lastName: true } } },
      }),
    ]);

  // Stats de plate-forme (candidatures, entreprises, escrow) — tolérant au vide
  const [applicationsCount, employersCount, escrowCount] = await Promise.all([
    prisma.application.count(),
    prisma.user.count({ where: { role: "EMPLOYER" } }),
    prisma.escrowAccount.count({ where: { status: { in: ["FUNDED", "DISPUTED", "RELEASED"] } } }),
  ]);

  const stats = [
    { icon: ClipboardCheck, value: String(jobsCount), label: "Annonces actives" },
    { icon: Building2, value: String(employersCount), label: "Employeurs & clients" },
    { icon: UserRound, value: String(usersCount), label: "Membres inscrits" },
    { icon: Handshake, value: String(applicationsCount), label: "Candidatures échangées" },
  ];

  return (
    <main>
      {/* HERO */}
      <section className="relative overflow-hidden bg-brand-950">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 25% 20%, #fcd116 0%, transparent 40%), radial-gradient(circle at 80% 30%, #1fa468 0%, transparent 45%), radial-gradient(circle at 55% 90%, #e8112d 0%, transparent 40%)",
          }}
        />
        <div className="container-page relative grid items-center gap-12 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div className="text-center lg:text-left">
            <Badge variant="gold" className="mb-6 !bg-gold-500/15 !text-gold-500 !ring-gold-500/30">
              <BadgeCheck className="h-3.5 w-3.5" />
              Paiement mobile money sécurisé par séquestre
            </Badge>
            <h1 className="text-balance text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl xl:text-6xl">
              Trouvez un <span className="text-gold-500">emploi</span> ou une{" "}
              <span className="text-brand-400">mission payée</span> au Bénin
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-balance text-lg text-stone-300 lg:mx-0">
              Offres salariées des entreprises du 229 et missions ponctuelles rémunérées en
              MTN MoMo, Moov Money ou Celtiis Cash — l&apos;argent est bloqué sur la
              plateforme et libéré quand le travail est validé.
            </p>

            {/* Recherche */}
            <form action="/jobs" method="GET" className="mx-auto mt-9 flex max-w-2xl flex-col gap-3 sm:flex-row lg:mx-0">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
                <input
                  name="q"
                  placeholder="Métier, compétence, entreprise…"
                  className="w-full rounded-lg border-0 bg-white py-3.5 pl-11 pr-4 text-sm text-stone-900 shadow-lg outline-none ring-2 ring-transparent transition placeholder:text-stone-400 focus:ring-gold-500"
                />
              </div>
              <select
                name="city"
                className="rounded-lg border-0 bg-white py-3.5 pl-4 pr-8 text-sm text-stone-700 shadow-lg outline-none sm:w-44"
                defaultValue=""
              >
                <option value="">Toutes les villes</option>
                <option>Cotonou</option>
                <option>Porto-Novo</option>
                <option>Abomey-Calavi</option>
                <option>Parakou</option>
                <option>Bohicon</option>
              </select>
              <button
                type="submit"
                className="rounded-lg bg-gold-500 px-7 py-3.5 text-sm font-bold text-stone-900 shadow-lg transition hover:bg-gold-400"
              >
                Rechercher
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm text-stone-300 lg:justify-start">
              <Link href="/jobs?type=OFFER" className="inline-flex items-center gap-1.5 hover:text-gold-500">
                Offres d&apos;emploi <ArrowRight className="h-4 w-4" />
              </Link>
              <span aria-hidden>·</span>
              <Link href="/jobs?type=MISSION" className="inline-flex items-center gap-1.5 hover:text-gold-500">
                Missions rémunérées <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Illustration */}
          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <Image
              src="/images/hero-illustration.svg"
              alt="Professionnels béninois connectés : développeur, artisan et client via Job Express"
              width={800}
              height={640}
              priority
              unoptimized
              className="w-full rounded-2xl shadow-2xl ring-1 ring-white/10"
            />
            <div className="absolute -left-3 top-6 flex items-center gap-2 rounded-xl bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur sm:-left-6">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                <ClipboardCheck className="h-4 w-4" />
              </span>
              <div className="text-left">
                <p className="text-sm font-extrabold text-stone-900">{jobsCount}</p>
                <p className="text-[11px] font-medium text-stone-500">annonces actives</p>
              </div>
            </div>
            <div className="absolute -right-3 bottom-8 flex items-center gap-2 rounded-xl bg-white/95 px-3.5 py-2.5 shadow-xl backdrop-blur sm:-right-6">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div className="text-left">
                <p className="text-sm font-extrabold text-stone-900">{escrowCount}</p>
                <p className="text-[11px] font-medium text-stone-500">paiements sécurisés</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="border-b border-stone-200 bg-white">
        <div className="container-page grid grid-cols-2 gap-6 py-10 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <s.icon className="h-6 w-6" />
              </span>
              <div>
                <p className="text-2xl font-extrabold text-stone-900">{s.value}</p>
                <p className="text-xs font-medium text-stone-500">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="py-16">
        <div className="container-page">
          <SectionTitle
            title="Explorez par secteur"
            subtitle="Des opportunités dans les domaines qui font tourner l'économie béninoise"
          />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/jobs?category=${c.slug}`}
                className="group rounded-xl border border-stone-200 bg-white p-5 text-center shadow-card transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lg"
              >
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition group-hover:bg-brand-100">
                  <CategoryIcon name={c.icon} className="h-6 w-6" />
                </span>
                <p className="mt-3 font-semibold text-stone-800 group-hover:text-brand-700">{c.name}</p>
                <p className="text-xs text-stone-400">{c._count.jobs} annonce(s)</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* MISSIONS */}
      <section className="bg-white py-16">
        <div className="container-page">
          <SectionTitle
            title="Missions rémunérées"
            subtitle="Paiement garanti : le client bloque les fonds avant le démarrage"
            action={<ButtonLink href="/jobs?type=MISSION" variant="outline" size="sm">Toutes les missions <ArrowRight className="h-4 w-4" /></ButtonLink>}
          />
          <div className="grid gap-6 md:grid-cols-3">
            {latestMissions.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
          </div>
        </div>
      </section>

      {/* OFFRES */}
      <section className="py-16">
        <div className="container-page">
          <SectionTitle
            title="Offres d'emploi en CDI / CDD"
            subtitle="Recrutements ouverts par des employeurs vérifiés"
            action={<ButtonLink href="/jobs?type=OFFER" variant="outline" size="sm">Toutes les offres <ArrowRight className="h-4 w-4" /></ButtonLink>}
          />
          <div className="grid gap-6 md:grid-cols-3">
            {latestOffers.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
          </div>
        </div>
      </section>

      {/* COMMENT ÇA MARCHE */}
      <section id="comment-ca-marche" className="bg-stone-100/70 py-16">
        <div className="container-page">
          <SectionTitle title="Comment ça marche" subtitle="Deux parcours, une seule plateforme" />
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-7">
              <Badge variant="brand">Candidats &amp; prestataires</Badge>
              <ol className="mt-5 space-y-4">
                {[
                  "Créez votre profil en 2 minutes (téléphone +229 requis).",
                  "Candidaturez aux offres ou proposez votre tarif sur une mission.",
                  "Pour une mission : le client bloque le paiement avant votre démarrage.",
                  "Livrez, le client valide, l'argent tombe sur votre mobile money.",
                ].map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm text-stone-600">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <ButtonLink href="/register?role=CANDIDATE" className="mt-6" size="sm">
                Je cherche un emploi / des missions
              </ButtonLink>
            </Card>

            <Card className="p-7">
              <Badge variant="gold">Employeurs &amp; clients</Badge>
              <ol className="mt-5 space-y-4">
                {[
                  "Publiez une offre salariée ou une mission avec son budget.",
                  "Comparez les candidatures et acceptez le meilleur profil.",
                  "Bloquez le paiement de la mission via mobile money.",
                  "Validez le travail : le prestataire est payé, vous êtes protégé.",
                ].map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm text-stone-600">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold-500 text-xs font-bold text-stone-900">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <ButtonLink href="/register?role=EMPLOYER" variant="secondary" className="mt-6" size="sm">
                Je recrute / je délègue
              </ButtonLink>
            </Card>
          </div>
        </div>
      </section>

      {/* ESCROW */}
      <section id="escrow" className="bg-brand-950 py-16">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2">
          <div>
            <Badge variant="gold" className="!bg-gold-500/15 !text-gold-500 !ring-gold-500/30">
              <ShieldCheck className="h-3.5 w-3.5" />
              Paiement séquestré (escrow)
            </Badge>
            <h2 className="mt-4 text-3xl font-extrabold text-white">
              Zéro impayé. Zéro travail fantôme.
            </h2>
            <p className="mt-4 text-stone-300">
              Sur chaque mission, les fonds sont bloqués par la plateforme avant le début du
              travail. Le prestataire voit que l&apos;argent existe ; le client garde la main
              jusqu&apos;à la validation. En cas de désaccord, notre équipe arbitre et rend un
              verdict : paiement, remboursement ou partage.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-stone-300">
              <li className="flex items-start gap-3">
                <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-gold-500" />
                Commission plateforme : 10 % du budget mission, prélevée uniquement sur les paiements réussis.
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-gold-500" />
                Litige ? Arbitrage transparent avec décisions traçables.
              </li>
            </ul>
          </div>
          <div className="space-y-6">
            <Image
              src="/images/escrow-illustration.svg"
              alt="Fonds bloqués avant le démarrage, paiement garanti à la validation du travail"
              width={640}
              height={480}
              unoptimized
              className="w-full rounded-2xl shadow-2xl ring-1 ring-white/10"
            />
            <Card className="border-brand-800 bg-brand-900/60 p-7 !shadow-none">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-300">Exemple concret</p>
            <div className="mt-5 space-y-4">
              {[
                { label: "Budget mission (site vitrine)", value: "250 000 FCFA", tone: "text-white" },
                { label: "Fonds bloqués par le client (MTN MoMo)", value: "− 250 000 FCFA", tone: "text-stone-300" },
                { label: "Livraison validée par le client", value: "Validé", tone: "text-brand-400" },
                { label: "Commission plateforme (10 %)", value: "25 000 FCFA", tone: "text-gold-500" },
                { label: "Prestataire reçoit", value: "225 000 FCFA", tone: "text-brand-400" },
              ].map((row, i) => (
                <div key={i} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-brand-800/60 pb-3 text-sm">
                  <span className="text-stone-300">{row.label}</span>
                  <span className={`shrink-0 font-bold ${row.tone}`}>{row.value}</span>
                </div>
              ))}
            </div>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="container-page">
          <Card className="flex flex-col items-center gap-5 bg-gradient-to-r from-brand-600 to-brand-800 p-10 text-center !shadow-none">
            <h2 className="text-3xl font-extrabold text-white">Prêt à saisir votre prochaine opportunité ?</h2>
            <p className="max-w-xl text-brand-100">
              Rejoignez la communauté Job Express Bénin. L&apos;inscription est gratuite,
              la publication d&apos;une offre est gratuite, seule la commission escrow est
              facturée — et uniquement quand le travail est payé.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink href="/register" variant="secondary" size="lg">Créer mon compte gratuit</ButtonLink>
              <ButtonLink href="/jobs" variant="outline" size="lg" className="!border-brand-300 !bg-transparent !text-white hover:!border-white">
                Voir les annonces
              </ButtonLink>
            </div>
          </Card>
        </div>
      </section>
    </main>
  );
}
