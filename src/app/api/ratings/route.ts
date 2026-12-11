import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, forbidden, conflict, requireSession, parseBody,
} from "@/lib/api";
import { ratingSchema } from "@/lib/validators";

/**
 * POST — noter la contrepartie d'une mission terminée (escrow RELEASED).
 * Une seule évaluation par utilisateur et par mission.
 */
export const POST = handler(async (req: Request) => {
  const session = await requireSession();
  const data = await parseBody(req, ratingSchema);

  const escrow = await prisma.escrowAccount.findUnique({ where: { jobId: data.jobId } });
  if (!escrow) throw notFound("Mission introuvable");
  if (escrow.status !== "RELEASED") throw conflict("La notation est possible après validation du travail");

  const isClient = escrow.clientId === session.userId;
  const isWorker = escrow.workerId === session.userId;
  if (!isClient && !isWorker) throw forbidden("Seules les parties peuvent s'évaluer");

  const existing = await prisma.rating.findUnique({
    where: { jobId_fromUserId: { jobId: data.jobId, fromUserId: session.userId } },
  });
  if (existing) throw conflict("Vous avez déjà évalué cette mission");

  const rating = await prisma.rating.create({
    data: {
      jobId: data.jobId,
      fromUserId: session.userId,
      toUserId: isClient ? escrow.workerId : escrow.clientId,
      score: data.score,
      comment: data.comment || null,
    },
  });

  return ok(rating, 201);
});
