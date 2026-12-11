import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, conflict, requireRole, parseBody,
} from "@/lib/api";
import { resolveDisputeSchema } from "@/lib/validators";

/**
 * POST — arbitrage d'un litige par un administrateur.
 *  - RELEASE : le prestataire est payé (net, commission prélevée)
 *  - REFUND  : le client est remboursé intégralement
 */
export const POST = handler(
  async (req: Request, { params }: { params: { escrowId: string } }) => {
    const session = await requireRole("ADMIN");
    const { outcome, note } = await parseBody(req, resolveDisputeSchema);

    const escrow = await prisma.escrowAccount.findUnique({ where: { id: params.escrowId } });
    if (!escrow) throw notFound("Séquestre introuvable");
    if (escrow.status !== "DISPUTED") throw conflict("Ce séquestre n'est pas en litige");

    const resolutionSuffix = note ? `\n\n[Arbitrage] ${note}` : "";

    if (outcome === "RELEASE") {
      await prisma.$transaction([
        prisma.transaction.create({
          data: {
            userId: escrow.workerId,
            escrowId: escrow.id,
            type: "ESCROW_RELEASE",
            amount: escrow.workerAmount,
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
          data: {
            status: "RELEASED",
            releasedAt: new Date(),
            disputeResolvedBy: session.userId,
            disputeDescription: (escrow.disputeDescription ?? "") + resolutionSuffix,
          },
        }),
        prisma.job.update({
          where: { id: escrow.jobId },
          data: { status: "COMPLETED" },
        }),
      ]);
      return ok({ status: "RELEASED" });
    }

    // REFUND
    await prisma.$transaction([
      prisma.transaction.create({
        data: {
          userId: escrow.clientId,
          escrowId: escrow.id,
          type: "ESCROW_REFUND",
          amount: escrow.amount,
          provider: escrow.provider,
          status: "COMPLETED",
          reference: escrow.reference,
        },
      }),
      prisma.escrowAccount.update({
        where: { id: escrow.id },
        data: {
          status: "REFUNDED",
          refundedAt: new Date(),
          disputeResolvedBy: session.userId,
          disputeDescription: (escrow.disputeDescription ?? "") + resolutionSuffix,
        },
      }),
      prisma.job.update({
        where: { id: escrow.jobId },
        data: { status: "CLOSED" },
      }),
    ]);

    return ok({ status: "REFUNDED" });
  }
);
