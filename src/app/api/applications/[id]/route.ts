import { prisma } from "@/lib/prisma";
import {
  handler, ok, notFound, forbidden, conflict, requireSession, parseBody,
} from "@/lib/api";
import { applicationDecisionSchema } from "@/lib/validators";
import { computeEscrowSplit } from "@/lib/money";

/**
 * PATCH — décision sur une candidature :
 *  - WITHDRAW  : par le candidat (si PENDING)
 *  - ACCEPT    : par l'auteur de l'annonce (crée le séquestre pour une mission)
 *  - REJECT    : par l'auteur de l'annonce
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
      if (application.status !== "PENDING") throw conflict("Seule une candidature en attente peut être retirée");
      const updated = await prisma.application.update({
        where: { id: application.id },
        data: { status: "WITHDRAWN" },
      });
      return ok(updated);
    }

    /* --------------------- Décision auteur de l'annonce ------------------- */
    if (job.authorId !== session.userId && session.role !== "ADMIN") throw forbidden();
    if (application.status !== "PENDING") throw conflict("Cette candidature a déjà été traitée");

    if (action === "REJECT") {
      const updated = await prisma.application.update({
        where: { id: application.id },
        data: { status: "REJECTED" },
      });
      return ok(updated);
    }

    // ACCEPT
    if (job.status !== "PUBLISHED") throw conflict("Cette annonce n'est plus ouverte");

    if (job.type === "MISSION") {
      if (job.escrow) throw conflict("Un prestataire est déjà sélectionné pour cette mission");
      if (!job.budget) throw conflict("Mission sans budget — ajoutez un budget avant de sélectionner");

      const split = computeEscrowSplit(job.budget);

      const [updatedApplication, escrow] = await prisma.$transaction([
        prisma.application.update({
          where: { id: application.id },
          data: { status: "ACCEPTED" },
        }),
        prisma.escrowAccount.create({
          data: {
            jobId: job.id,
            clientId: job.authorId,
            workerId: application.userId,
            amount: split.amount,
            fee: split.fee,
            workerAmount: split.workerAmount,
            status: "CREATED",
          },
        }),
        prisma.job.update({
          where: { id: job.id },
          data: { status: "IN_PROGRESS", selectedApplicationId: application.id },
        }),
        // Auto-rejet des autres candidatures PENDING (une seule place)
        prisma.application.updateMany({
          where: { jobId: job.id, status: "PENDING", id: { not: application.id } },
          data: { status: "REJECTED" },
        }),
      ]);

      return ok({ application: updatedApplication, escrowId: escrow.id });
    }

    // OFFER : acceptation simple
    const updated = await prisma.application.update({
      where: { id: application.id },
      data: { status: "ACCEPTED" },
    });
    return ok({ application: updated });
  }
);
