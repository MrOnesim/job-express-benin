import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handler, ok, notFound, forbidden, conflict, requireSession, parseBody } from "@/lib/api";

const patchSchema = z.object({
  status: z.enum(["PUBLISHED", "CLOSED"]).optional(),
  deadline: z.string().datetime().nullable().optional(),
});

/** PATCH — propriétaire (publier / fermer) ou admin. */
export const PATCH = handler(
  async (req: Request, { params }: { params: { id: string } }) => {
    const session = await requireSession();
    const data = await parseBody(req, patchSchema);

    const job = await prisma.job.findUnique({
      where: { id: params.id },
      include: { _count: { select: { applications: true } }, escrow: { select: { id: true, status: true } } },
    });
    if (!job) throw notFound("Annonce introuvable");

    const isOwner = job.authorId === session.userId;
    const isAdmin = session.role === "ADMIN";
    if (!isOwner && !isAdmin) throw forbidden();

    if (data.status === "CLOSED" && job.escrow && job.escrow.status !== "RELEASED" && job.escrow.status !== "REFUNDED") {
      throw conflict("Impossible de fermer une mission dont le paiement est en cours");
    }

    const updated = await prisma.job.update({
      where: { id: job.id },
      data: {
        status: data.status,
        ...(data.deadline !== undefined ? { deadline: data.deadline ? new Date(data.deadline) : null } : {}),
      },
      select: { id: true, status: true },
    });
    return ok(updated);
  }
);

/** DELETE — propriétaire, seulement sans paiement en cours. */
export const DELETE = handler(async (_req: Request, { params }: { params: { id: string } }) => {
  const session = await requireSession();

  const job = await prisma.job.findUnique({
    where: { id: params.id },
    include: { escrow: { select: { status: true } } },
  });
  if (!job) throw notFound("Annonce introuvable");

  if (job.authorId !== session.userId && session.role !== "ADMIN") throw forbidden();

  const escrowActive = job.escrow && !["RELEASED", "REFUNDED"].includes(job.escrow.status);
  if (escrowActive) throw conflict("Suppression impossible : un paiement séquestré est actif sur cette mission");

  await prisma.job.delete({ where: { id: job.id } });
  return ok({ deleted: true });
});
