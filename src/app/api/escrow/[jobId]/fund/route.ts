import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, forbidden, conflict, requireSession, parseBody,
} from "@/lib/api";
import { fundSchema } from "@/lib/validators";
import { makeReference } from "@/lib/money";
import type { Provider } from "@prisma/client";

const USSD_PREFIX: Record<Provider, string> = {
  MTN_MONEY: "*880*",
  MOOV_MONEY: "*858*",
  CELTIIS_CASH: "*822*",
};

/**
 * POST — initie le blocage des fonds (client uniquement).
 * Simulation d'un appel opérateur : retourne une référence et un code USSD.
 * En production, remplacer par l'API MTN / Moov / Celtiis + webhook signé.
 */
export const POST = handler(
  async (req: Request, { params }: { params: { jobId: string } }) => {
    const session = await requireSession();
    const { provider, phone } = await parseBody(req, fundSchema);

    const job = await prisma.job.findUnique({ where: { id: params.jobId }, include: { escrow: true } });
    if (!job || job.type !== "MISSION") throw notFound("Mission introuvable");
    if (job.authorId !== session.userId) throw forbidden("Seul le client de la mission peut payer");
    if (!job.escrow) throw conflict("Sélectionnez d'abord un prestataire");
    if (job.escrow.status !== "CREATED") throw conflict("Ce séquestre n'est plus en attente de financement");

    const pending = await prisma.transaction.findFirst({
      where: { escrowId: job.escrow.id, status: "PENDING" },
    });
    if (pending) {
      return ok({ reference: pending.reference, ussdCode: null, message: "Paiement déjà initié — validez la réception sur votre téléphone." });
    }

    const reference = makeReference("ESC");

    await prisma.transaction.create({
      data: {
        userId: session.userId,
        escrowId: job.escrow.id,
        type: "ESCROW_DEPOSIT",
        amount: -job.escrow.amount, // débit client
        provider,
        status: "PENDING",
        reference,
      },
    });

    // Mise à jour de l'opérateur choisi sur le séquestre
    await prisma.escrowAccount.update({
      where: { id: job.escrow.id },
      data: { provider, reference },
    });

    return ok({
      reference,
      ussdCode: `${USSD_PREFIX[provider]}4*${job.escrow.amount}#`,
      message: `Demande envoyée : validez sur votre téléphone ${phone} avec votre code PIN.`,
    });
  }
);
