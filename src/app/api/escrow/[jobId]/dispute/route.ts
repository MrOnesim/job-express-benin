import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, forbidden, conflict, requireSession, parseBody,
} from "@/lib/api";
import { assertClaim, claimTransition } from "@/lib/escrow";
import { disputeSchema } from "@/lib/validators";

/** POST — ouvre un litige (client ou prestataire, séquestre financé). */
export const POST = handler(
  async (req: Request, { params }: { params: { jobId: string } }) => {
    const session = await requireSession();
    const data = await parseBody(req, disputeSchema);

    const escrow = await prisma.escrowAccount.findUnique({ where: { jobId: params.jobId } });
    if (!escrow) throw notFound("Séquestre introuvable");

    const isParty = escrow.clientId === session.userId || escrow.workerId === session.userId;
    if (!isParty) throw forbidden("Seules les parties de la mission peuvent ouvrir un litige");
    if (escrow.status !== "FUNDED") throw conflict("Un litige ne peut être ouvert que sur un paiement bloqué");

    assertClaim(
      await claimTransition(prisma, escrow.id, "FUNDED", "DISPUTED", {
        disputeReason: data.reason,
        disputeDescription: data.description,
      })
    );

    return ok({ status: "DISPUTED" });
  }
);
