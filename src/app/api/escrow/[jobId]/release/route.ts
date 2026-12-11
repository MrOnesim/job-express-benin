import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, forbidden, conflict, requireSession,
} from "@/lib/api";

/**
 * POST — libère les fonds au prestataire (validation client).
 * Enregistre : paiement prestataire (net) + commission plateforme.
 */
export const POST = handler(
  async (_req: Request, { params }: { params: { jobId: string } }) => {
    const session = await requireSession();

    const escrow = await prisma.escrowAccount.findUnique({ where: { jobId: params.jobId } });
    if (!escrow) throw notFound("Séquestre introuvable");
    if (escrow.clientId !== session.userId) throw forbidden("Seul le client peut valider le travail");
    if (escrow.status !== "FUNDED") throw conflict("Le séquestre doit être financé pour être libéré");

    await prisma.$transaction([
      prisma.transaction.create({
        data: {
          userId: escrow.workerId,
          escrowId: escrow.id,
          type: "ESCROW_RELEASE",
          amount: escrow.workerAmount, // crédit prestataire
          provider: escrow.provider,
          status: "COMPLETED",
          reference: escrow.reference,
        },
      }),
      prisma.transaction.create({
        data: {
          userId: escrow.clientId,
          escrowId: escrow.id,
          type: "PLATFORM_FEE",
          amount: escrow.fee,
          provider: escrow.provider,
          status: "COMPLETED",
          reference: escrow.reference,
        },
      }),
      prisma.escrowAccount.update({
        where: { id: escrow.id },
        data: { status: "RELEASED", releasedAt: new Date() },
      }),
      prisma.job.update({
        where: { id: escrow.jobId },
        data: { status: "COMPLETED" },
      }),
    ]);

    return ok({ status: "RELEASED", workerAmount: escrow.workerAmount });
  }
);
