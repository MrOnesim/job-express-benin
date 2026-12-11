import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, forbidden, conflict, requireSession, parseBody,
} from "@/lib/api";
import { applicationDecisionSchema } from "@/lib/validators";
import { computeEscrowSplit } from "@/lib/money";

/**
 * PATCH — décision sur une candidature.
 * Les transitions sont atomiques (UPDATE ... WHERE status = PENDING) :
 * accepter deux fois la même candidature est impossible, même en concurrence.
 */
export const PATCH = handler(
  async (req: Request, { params }: { params: { id: string } }) => {
    const session = await requireSession();
    const { action } = await parseBody(req, applicationDecisionSchema);

    const application = await prisma.application.findUnique({
      where: { id: params.id },
      include: { job: { include: { escrow: true } } },
    });
    if (!application) throw notFound("Candidature introuvable");

    const job = application.job;

    /* ------------------------------ Retrait ------------------------------- */
    if (action === "WITHDRAW") {
      if (application.userId !== session.userId) throw forbidden();
      const claimed = await prisma.application.updateMany({
        where: { id: application.id, status: "PENDING" },
        data: { status: "WITHDRAWN" },
      });
      if (!claimed.count) throw conflict("Seule une candidature en attente peut être retirée");
      return ok({ id: application.id, status: "WITHDRAWN" });
    }

    /* --------------------- Décision auteur de l'annonce ------------------- */
    if (job.authorId !== session.userId && session.role !== "ADMIN") throw forbidden();

    if (action === "REJECT") {
      const claimed = await prisma.application.updateMany({
        where: { id: application.id, status: "PENDING" },
        data: { status: "REJECTED" },
      });
      if (!claimed.count) throw conflict("Cette candidature a déjà été traitée");
      return ok({ id: application.id, status: "REJECTED" });
    }

    /* ----------------------------- Acceptation ---------------------------- */
    let escrowId: string | null = null;

    await prisma.$transaction(async (tx) => {
      const claimed = await tx.application.updateMany({
        where: { id: application.id, status: "PENDING" },
        data: { status: "ACCEPTED" },
      });
      if (!claimed.count) throw conflict("Cette candidature a déjà été traitée");

      const current = await tx.job.findUnique({
        where: { id: job.id },
        include: { escrow: true },
      });
      if (!current || current.status !== "PUBLISHED") {
        throw conflict("Cette annonce n'est plus ouverte");
      }

      if (job.type === "MISSION") {
        if (current.escrow) throw conflict("Un prestataire est déjà sélectionné pour cette mission");
        if (!job.budget) throw conflict("Mission sans budget — ajoutez un budget avant de sélectionner");

        const split = computeEscrowSplit(job.budget);
        const escrow = await tx.escrowAccount.create({
          data: {
            jobId: job.id,
            clientId: job.authorId,
            workerId: application.userId,
            amount: split.amount,
            fee: split.fee,
            workerAmount: split.workerAmount,
            status: "CREATED",
          },
        });
        escrowId = escrow.id;

        await tx.job.update({
          where: { id: job.id },
          data: { status: "IN_PROGRESS", selectedApplicationId: application.id },
        });
        // Une seule place sur une mission : les autres candidatures sont refusées.
        await tx.application.updateMany({
          where: { jobId: job.id, status: "PENDING", id: { not: application.id } },
          data: { status: "REJECTED" },
        });
      }
    });

    return ok({ id: application.id, status: "ACCEPTED", escrowId });
  }
);
