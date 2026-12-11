import { Prisma, type EscrowStatus, type Provider } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { conflict } from "@/lib/api";
import { makeReference } from "@/lib/money";

type Db = Prisma.TransactionClient | typeof prisma;

/**
 * Transition de statut ATOMIQUE : UPDATE ... WHERE id = ? AND status = from.
 * Un seul appel concurrent obtient count = 1 ; les autres échouent.
 * C'est le verrou qui empêche les doubles paiements / remboursements.
 */
export async function claimTransition(
  db: Db,
  escrowId: string,
  from: EscrowStatus,
  to: EscrowStatus,
  extra?: Prisma.EscrowAccountUpdateManyMutationInput
): Promise<boolean> {
  const result = await db.escrowAccount.updateMany({
    where: { id: escrowId, status: from },
    data: { status: to, ...extra },
  });
  return result.count === 1;
}

export function assertClaim(claimed: boolean): void {
  if (!claimed) {
    throw conflict("Séquestre déjà traité : opération refusée (concurrence détectée)");
  }
}

function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

/**
 * Débit idempotent : une seule transaction PENDING par séquestre,
 * garantie par la contrainte UNIQUE sur Transaction.idempotencyKey.
 */
export async function initiateDeposit({
  escrowId,
  userId,
  amount,
  provider,
}: {
  escrowId: string;
  userId: string;
  amount: number;
  provider: Provider;
}): Promise<{ reference: string; alreadyPending: boolean }> {
  const idempotencyKey = `fund:${escrowId}`;

  const existing = await prisma.transaction.findUnique({ where: { idempotencyKey } });
  if (existing) {
    if (existing.status === "COMPLETED") throw conflict("Ce paiement est déjà confirmé");
    return { reference: existing.reference ?? "", alreadyPending: true };
  }

  const reference = makeReference("ESC");
  try {
    await prisma.transaction.create({
      data: {
        userId,
        escrowId,
        type: "ESCROW_DEPOSIT",
        amount: -amount,
        provider,
        status: "PENDING",
        reference,
        idempotencyKey,
      },
    });
    await prisma.escrowAccount.update({
      where: { id: escrowId },
      data: { provider, reference },
    });
    return { reference, alreadyPending: false };
  } catch (err) {
    // Un appel concurrent a gagné la course : on récupère sa référence.
    if (isUniqueViolation(err)) {
      const winner = await prisma.transaction.findUnique({ where: { idempotencyKey } });
      if (winner) return { reference: winner.reference ?? "", alreadyPending: true };
    }
    throw err;
  }
}
