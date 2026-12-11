import { Prisma, type JobType, type ContractType, type ExperienceLevel } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { handler, ok, notFound, requireSession, parseBody } from "@/lib/api";
import { createJobSchema } from "@/lib/validators";
import { uniqueSlug } from "@/lib/slug";

/** GET /api/jobs — liste publique avec filtres. */
export const GET = handler(async (req: Request) => {
  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim();
  const type = url.searchParams.get("type");
  const city = url.searchParams.get("city");
  const category = url.searchParams.get("category");
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const take = Math.min(24, Math.max(1, Number(url.searchParams.get("limit") ?? 12) || 12));

  const where: Prisma.JobWhereInput = { status: "PUBLISHED" };
  if (type === "OFFER" || type === "MISSION") where.type = type as JobType;
  if (city) where.city = city;
  if (category) where.category = { slug: category };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const [jobs, total] = await Promise.all([
    prisma.job.findMany({
      where,
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * take,
      take,
      select: {
        id: true, slug: true, type: true, title: true, city: true, status: true,
        salaryMin: true, salaryMax: true, budget: true, createdAt: true,
        category: { select: { slug: true, name: true, icon: true } },
        author: { select: { company: true, firstName: true, lastName: true } },
      },
    }),
    prisma.job.count({ where }),
  ]);

  return ok({ jobs, total, page, pages: Math.ceil(total / take) });
});

/** POST /api/jobs — publication (tous rôles authentifiés). */
export const POST = handler(async (req: Request) => {
  const session = await requireSession();
  const data = await parseBody(req, createJobSchema);

  const category = await prisma.category.findUnique({ where: { slug: data.categorySlug } });
  if (!category) throw notFound("Catégorie introuvable");

  const job = await prisma.job.create({
    data: {
      slug: uniqueSlug(data.title),
      type: data.type,
      status: "PUBLISHED",
      title: data.title,
      description: data.description,
      requirements: data.requirements || null,
      categoryId: category.id,
      authorId: session.userId,
      city: data.city,
      contractType: (data.contractType as ContractType) ?? null,
      experienceLevel: (data.experienceLevel as ExperienceLevel) ?? null,
      salaryMin: data.salaryMin ?? null,
      salaryMax: data.salaryMax ?? null,
      budget: data.budget ?? null,
      deadline: data.deadline ? new Date(data.deadline) : null,
    },
    select: { id: true, slug: true, title: true },
  });

  return ok(job, 201);
});
