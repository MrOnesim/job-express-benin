import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, forbidden, conflict, requireSession,
} from "@/lib/api";

/**
 * POST — rembourse le client (mission annulée avant validation).
 * Réservé au client, séquestre financé, aucun litige en cours.
 */
export const POST = handler(
  async (_req: Request, { params }: { params: { jobId: string } }) => {
    const session = await requireSession();

    const escrow = await prisma.escrowAccount.findUnique({ where: { jobId: params.jobId } });
    if (!escrow) throw notFound("Séquestre introuvable");
    if (escrow.clientId !== session.userId) throw forbidden();
    if (escrow.status !== "FUNDED") throw conflict("Seul un séquestre financé peut être remboursé");

    await prisma.$transaction([
      prisma.transaction.create({
        data: {
          userId: escrow.clientId,
          escrowId: escrow.id,
          type: "ESCROW_REFUND",
          amount: escrow.amount, // crédit client intégral
          provider: escrow.provider,
          status: "COMPLETED",
          reference: escrow.reference,
        },
      }),
      prisma.escrowAccount.update({
        where: { id: escrow.id },
        data: { status: "REFUNDED", refundedAt: new Date() },
      }),
      prisma.job.update({
        where: { id: escrow.jobId },
        data: { status: "CLOSED" },
      }),
    ]);

    return ok({ status: "REFUNDED" });
  }
);
