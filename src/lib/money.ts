/**
 * Règles monétaires de la plateforme (FCFA / XOF).
 * Fonctions pures — testées dans tests/money.test.ts.
 */

/** Commission de la plateforme : 10 % du montant séquestré. */
export const PLATFORM_FEE_RATE = 0.1;

/** Montant minimal d'une mission en FCFA. */
export const MIN_MISSION_BUDGET = 500;

export interface EscrowSplit {
  amount: number;
  fee: number;
  workerAmount: number;
}

/**
 * Calcule la répartition client / plateforme / intervenant.
 * La commission est plafonnée à 25 000 FCFA pour rester attractive
 * sur les gros budgets et ne jamais excéder le montant.
 */
export function computeEscrowSplit(amount: number): EscrowSplit {
  if (!Number.isInteger(amount) || amount < MIN_MISSION_BUDGET) {
    throw new RangeError(`Le budget doit être un entier ≥ ${MIN_MISSION_BUDGET} FCFA`);
  }
  const rawFee = Math.floor(amount * PLATFORM_FEE_RATE);
  const fee = Math.min(rawFee, 25_000);
  return { amount, fee, workerAmount: amount - fee };
}

/** Formate un montant en FCFA : 25000 -> "25 000 FCFA". */
export function formatFcfa(amount: number): string {
  return `${amount.toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ")} FCFA`;
}

/** Formate une fourchette de salaire mensuel. */
export function formatSalary(min?: number | null, max?: number | null): string {
  if (min && max) return `${formatFcfa(min)} – ${formatFcfa(max)} / mois`;
  if (min) return `À partir de ${formatFcfa(min)} / mois`;
  if (max) return `Jusqu'à ${formatFcfa(max)} / mois`;
  return "Salaire à négocier";
}

/** Référence de transaction lisible et unique. */
export function makeReference(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const stamp = Date.now().toString(36).toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}
