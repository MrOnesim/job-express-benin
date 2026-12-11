import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, forbidden, conflict, requireSession, parseBody,
} from "@/lib/api";
import { initiateDeposit } from "@/lib/escrow";
import { fundSchema } from "@/lib/validators";
import type { Provider } from "@prisma/client";

const USSD_PREFIX: Record<Provider, string> = {
  MTN_MONEY: "*880*",
  MOOV_MONEY: "*858*",
  CELTIIS_CASH: "*822*",
};

/**
 * POST — initie le blocage des fonds (client uniquement).
 * Le débit est IDÉMPOTENT (clé unique `fund:<escrowId>`) : deux appels
 * concurrents partagent la même référence, jamais deux débits.
 * En production : remplacer par l'API MTN / Moov / Celtiis + webhook signé.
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

    const { reference, alreadyPending } = await initiateDeposit({
      escrowId: job.escrow.id,
      userId: session.userId,
      amount: job.escrow.amount,
      provider,
    });

    return ok({
      reference,
      ussdCode: alreadyPending ? null : `${USSD_PREFIX[provider]}4*${job.escrow.amount}#`,
      message: alreadyPending
        ? "Paiement déjà initié — validez la réception sur votre téléphone."
        : `Demande envoyée : validez sur votre téléphone ${phone} avec votre code PIN.`,
    });
  }
);
