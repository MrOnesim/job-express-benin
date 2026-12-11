import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, forbidden, conflict, requireSession, parseBody,
} from "@/lib/api";
import { assertClaim, claimTransition } from "@/lib/escrow";
import { confirmSchema } from "@/lib/validators";

/**
 * POST — confirmation du paiement (client après validation sur son téléphone).
 * SIMULATION : en production, cette étape est déclenchée par le webhook
 * signé de l'opérateur (MTN / Moov / Celtiis), pas par le client.
 * Transition atomique CREATED → FUNDED : une seule confirmation possible.
 */
export const POST = handler(
  async (req: Request, { params }: { params: { jobId: string } }) => {
    const session = await requireSession();
    const { reference } = await parseBody(req, confirmSchema);

    const escrow = await prisma.escrowAccount.findUnique({ where: { jobId: params.jobId } });
    if (!escrow) throw notFound("Séquestre introuvable");
    if (escrow.clientId !== session.userId) throw forbidden();

    const payment = await prisma.transaction.findFirst({
      where: { escrowId: escrow.id, reference, status: "PENDING", type: "ESCROW_DEPOSIT" },
    });
    if (!payment) throw conflict("Aucun paiement en attente pour cette référence");

    await prisma.$transaction(async (tx) => {
      assertClaim(
        await claimTransition(tx, escrow.id, "CREATED", "FUNDED", {
          fundedAt: new Date(),
          provider: payment.provider,
        })
      );
      await tx.transaction.update({
        where: { id: payment.id },
        data: { status: "COMPLETED" },
      });
    });

    return ok({ status: "FUNDED", message: "Fonds bloqués sur la plateforme" });
  }
);
