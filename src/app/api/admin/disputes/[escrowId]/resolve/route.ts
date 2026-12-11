import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, conflict, requireRole, parseBody,
} from "@/lib/api";
import { assertClaim, claimTransition } from "@/lib/escrow";
import { resolveDisputeSchema } from "@/lib/validators";

/**
 * POST — arbitrage d'un litige par un administrateur.
 * Transition atomique DISPUTED → RELEASED | REFUNDED : une decision ne peut
 * pas être rendue deux fois, même avec deux admin qui cliquent ensemble.
 */
export const POST = handler(
  async (req: Request, { params }: { params: { escrowId: string } }) => {
    const session = await requireRole("ADMIN");
    const { outcome, note } = await parseBody(req, resolveDisputeSchema);

    const escrow = await prisma.escrowAccount.findUnique({ where: { id: params.escrowId } });
    if (!escrow) throw notFound("Séquestre introuvable");
    if (escrow.status !== "DISPUTED") throw conflict("Ce séquestre n'est pas en litige");

    const resolutionSuffix = note ? `\n\n[Arbitrage] ${note}` : "";
    const description = (escrow.disputeDescription ?? "") + resolutionSuffix;
    const finalStatus = outcome === "RELEASE" ? "RELEASED" : "REFUNDED";

    await prisma.$transaction(async (tx) => {
      assertClaim(
        await claimTransition(tx, escrow.id, "DISPUTED", finalStatus, {
          ...(outcome === "RELEASE" ? { releasedAt: new Date() } : { refundedAt: new Date() }),
          disputeResolvedBy: session.userId,
          disputeDescription: description,
        })
      );

      if (outcome === "RELEASE") {
        await tx.transaction.createMany({
          data: [
            {
              userId: escrow.workerId,
              escrowId: escrow.id,
              type: "ESCROW_RELEASE",
              amount: escrow.workerAmount,
              provider: escrow.provider,
              status: "COMPLETED",
              reference: escrow.reference,
            },
            {
              userId: escrow.clientId,
              escrowId: escrow.id,
              type: "PLATFORM_FEE",
              amount: escrow.fee,
              provider: escrow.provider,
              status: "COMPLETED",
              reference: escrow.reference,
            },
          ],
        });
      } else {
        await tx.transaction.create({
          data: {
            userId: escrow.clientId,
            escrowId: escrow.id,
            type: "ESCROW_REFUND",
            amount: escrow.amount,
            provider: escrow.provider,
            status: "COMPLETED",
            reference: escrow.reference,
          },
        });
      }

      await tx.job.update({
        where: { id: escrow.jobId },
        data: { status: outcome === "RELEASE" ? "COMPLETED" : "CLOSED" },
      });
    });

    return ok({ status: finalStatus });
  }
);
