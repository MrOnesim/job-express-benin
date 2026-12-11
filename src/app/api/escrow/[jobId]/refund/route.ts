import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, forbidden, conflict, requireSession,
} from "@/lib/api";
import { assertClaim, claimTransition } from "@/lib/escrow";

/** POST — remboursement intégral au client (transition atomique FUNDED → REFUNDED). */
export const POST = handler(
  async (_req: Request, { params }: { params: { jobId: string } }) => {
    const session = await requireSession();

    const escrow = await prisma.escrowAccount.findUnique({ where: { jobId: params.jobId } });
    if (!escrow) throw notFound("Séquestre introuvable");
    if (escrow.clientId !== session.userId) throw forbidden();
    if (escrow.status !== "FUNDED") throw conflict("Seul un séquestre financé peut être remboursé");

    await prisma.$transaction(async (tx) => {
      assertClaim(
        await claimTransition(tx, escrow.id, "FUNDED", "REFUNDED", { refundedAt: new Date() })
      );
      await tx.transaction.create({
        data: {
          userId: escrow.clientId,
          escrowId: escrow.id,
          type: "ESCROW_REFUND",
          amount: escrow.amount, // crédit client intégral
          provider: escrow.provider,
          status: "COMPLETED",
          reference: escrow.reference,
        },
      });
      await tx.job.update({
        where: { id: escrow.jobId },
        data: { status: "CLOSED" },
      });
    });

    return ok({ status: "REFUNDED" });
  }
);
