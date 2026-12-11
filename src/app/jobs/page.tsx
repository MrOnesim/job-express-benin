import { Prisma, type JobType } from "@prisma/client";
import { SearchX } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Card, EmptyState } from "@/components/ui";
import { JobCard } from "@/components/job-card";
import { CITIES } from "@/lib/validators";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Offres d'emploi & missions rémunérées",
  description:
    "Parcourez les offres d'emploi et missions payées en mobile money à Cotonou, Porto-Novo, Parakou et partout au Bénin.",
};

interface SearchParams {
  q?: string;
  type?: string;
  city?: string;
  category?: string;
}

const PAGE_SIZE = 9;

export default async function JobsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { q, type, city, category } = searchParams;

  const where: Prisma.JobWhereInput = { status: "PUBLISHED" };
  if (type === "OFFER" || type === "MISSION") where.type = type as JobType;
  if (city && (CITIES as readonly string[]).includes(city)) where.city = city;
  if (category) where.category = { slug: category };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { author: { is: { company: { contains: q, mode: "insensitive" } } } },
    ];
  }

  const [jobs, total, categories] = await Promise.all([
    prisma.job.findMany({
      where,
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: PAGE_SIZE,
      include: {
        category: true,
        author: { select: { company: true, firstName: true, lastName: true } },
      },
    }),
    prisma.job.count({ where }),
    prisma.category.findMany({ orderBy: { order: "asc" } }),
  ]);

  return (
    <main className="container-page py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-stone-900">
          Offres d&apos;emploi &amp; missions
        </h1>
        <p className="mt-2 text-stone-500">
          {total} annonce{total > 1 ? "s" : ""} active{total > 1 ? "s" : ""}
          {q ? ` pour « ${q} »` : ""}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        {/* Filtres — formulaire GET sans JS, fonctionne toujours */}
        <form method="GET" action="/jobs" className="h-fit rounded-xl border border-stone-200 bg-white p-5 shadow-card lg:sticky lg:top-20">
          <p className="mb-4 text-sm font-bold uppercase tracking-wide text-stone-400">Filtres</p>

          <div className="space-y-4">
            <div>
              <label htmlFor="q" className="field-label">Mot-clé</label>
              <input
                id="q"
                name="q"
                defaultValue={q ?? ""}
                placeholder="Métier, entreprise…"
                className="input"
              />
            </div>

            <div>
              <label htmlFor="type" className="field-label">Type d&apos;annonce</label>
              <select id="type" name="type" defaultValue={type ?? ""} className="select">
                <option value="">Toutes</option>
                <option value="OFFER">Offres d&apos;emploi</option>
                <option value="MISSION">Missions rémunérées</option>
              </select>
            </div>

            <div>
              <label htmlFor="category" className="field-label">Secteur</label>
              <select id="category" name="category" defaultValue={category ?? ""} className="select">
                <option value="">Tous les secteurs</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="city" className="field-label">Ville</label>
              <select id="city" name="city" defaultValue={city ?? ""} className="select">
                <option value="">Toutes les villes</option>
                {CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              Appliquer les filtres
            </button>
            {(q || type || city || category) && (
              <a href="/jobs" className="block text-center text-xs font-medium text-stone-400 hover:text-flame-600">
                Réinitialiser
              </a>
            )}
          </div>
        </form>

        {/* Résultats */}
        <div>
          {jobs.length === 0 ? (
            <EmptyState
              icon={<SearchX className="h-12 w-12" />}
              title="Aucune annonce ne correspond à votre recherche"
              description="Essayez d'élargir vos filtres ou revenez plus tard : de nouvelles annonces sont publiées chaque semaine."
            />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {jobs.map((j) => (
                <JobCard key={j.id} job={j} />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
