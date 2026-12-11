import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, forbidden, conflict, requireSession, parseBody,
} from "@/lib/api";
import { confirmSchema } from "@/lib/validators";

/**
 * POST — confirmation du paiement (client après validation sur son téléphone).
 * ⚠️ SIMULATION : en production, cette étape est déclenchée par le webhook
 * signé de l'opérateur (MTN / Moov / Celtiis), pas par le client.
 */
export const POST = handler(
  async (req: Request, { params }: { params: { jobId: string } }) => {
    const session = await requireSession();
    const { reference } = await parseBody(req, confirmSchema);

    const escrow = await prisma.escrowAccount.findUnique({ where: { jobId: params.jobId } });
    if (!escrow) throw notFound("Séquestre introuvable");
    if (escrow.clientId !== session.userId) throw forbidden();

    const tx = await prisma.transaction.findFirst({
      where: { escrowId: escrow.id, reference, status: "PENDING", type: "ESCROW_DEPOSIT" },
    });
    if (!tx) throw conflict("Aucun paiement en attente pour cette référence");

    const [updatedEscrow] = await prisma.$transaction([
      prisma.escrowAccount.update({
        where: { id: escrow.id },
        data: { status: "FUNDED", fundedAt: new Date(), provider: tx.provider },
      }),
      prisma.transaction.update({
        where: { id: tx.id },
        data: { status: "COMPLETED" },
      }),
    ]);

    return ok({ status: updatedEscrow.status, message: "Fonds bloqués sur la plateforme" });
  }
);
