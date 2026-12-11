import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, forbidden, conflict, requireSession, parseBody,
} from "@/lib/api";
import { applySchema } from "@/lib/validators";

/** POST — postuler à une annonce (candidats / prestataires). */
export const POST = handler(
  async (req: Request, { params }: { params: { id: string } }) => {
    const session = await requireSession();
    if (session.role !== "CANDIDATE") {
      throw forbidden("Seuls les comptes candidat / prestataire peuvent postuler");
    }

    const data = await parseBody(req, applySchema);

    const job = await prisma.job.findUnique({
      where: { id: params.id },
      include: { _count: { select: { applications: true } } },
    });
    if (!job || job.status === "CLOSED") throw notFound("Annonce introuvable ou fermée");
    if (job.authorId === session.userId) throw forbidden("Impossible de postuler à votre propre annonce");
    if (job.status !== "PUBLISHED") throw conflict("Cette annonce n'accepte plus de candidatures");
    if (job.type === "MISSION" && !data.proposedBudget) {
      throw conflict("Un tarif est requis pour candidater à une mission");
    }

    const existing = await prisma.application.findUnique({
      where: { jobId_userId: { jobId: job.id, userId: session.userId } },
    });
    if (existing && existing.status === "PENDING") {
      throw conflict("Vous avez déjà postulé — candidature en cours d'examen");
    }

    const application = await prisma.application.upsert({
      where: { jobId_userId: { jobId: job.id, userId: session.userId } },
      update: {
        status: "PENDING",
        coverLetter: data.coverLetter || null,
        proposedBudget: data.proposedBudget ?? null,
      },
      create: {
        jobId: job.id,
        userId: session.userId,
        coverLetter: data.coverLetter || null,
        proposedBudget: data.proposedBudget ?? null,
      },
      include: { user: { select: { id: true, firstName: true, lastName: true } } },
    });

    return ok(application, 201);
  }
);

/** GET — liste des candidatures (auteur de l'annonce ou admin). */
export const GET = handler(async (_req: Request, { params }: { params: { id: string } }) => {
  const session = await requireSession();

  const job = await prisma.job.findUnique({ where: { id: params.id } });
  if (!job) throw notFound("Annonce introuvable");
  if (job.authorId !== session.userId && session.role !== "ADMIN") throw forbidden();

  const applications = await prisma.application.findMany({
    where: { jobId: job.id },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, firstName: true, lastName: true, headline: true, city: true, phone: true } },
    },
  });

  return ok({ applications, total: applications.length });
});
