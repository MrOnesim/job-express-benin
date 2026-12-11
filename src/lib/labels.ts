/** Libellés français des énumérations (affichage). */

export const JOB_TYPE_LABEL: Record<string, string> = {
  OFFER: "Offre d'emploi",
  MISSION: "Mission rémunérée",
};

export const JOB_STATUS_LABEL: Record<string, string> = {
  PUBLISHED: "Publiée",
  IN_PROGRESS: "En cours",
  COMPLETED: "Terminée",
  CLOSED: "Fermée",
};

export const CONTRACT_TYPE_LABEL: Record<string, string> = {
  FULL_TIME: "Temps plein",
  PART_TIME: "Temps partiel",
  CONTRACT: "CDD / Contrat",
  INTERNSHIP: "Stage",
  FREELANCE: "Freelance",
};

export const EXPERIENCE_LABEL: Record<string, string> = {
  BEGINNER: "Débutant",
  INTERMEDIATE: "Intermédiaire",
  ADVANCED: "Confirmé",
  EXPERT: "Expert",
};

export const APPLICATION_STATUS_LABEL: Record<string, string> = {
  PENDING: "En attente",
  ACCEPTED: "Acceptée",
  REJECTED: "Refusée",
  WITHDRAWN: "Retirée",
};

export const ESCROW_STATUS_LABEL: Record<string, string> = {
  CREATED: "À financer",
  FUNDED: "Fonds bloqués",
  DISPUTED: "Litige en cours",
  RELEASED: "Payé à l'intervenant",
  REFUNDED: "Remboursé au client",
};

export const PROVIDER_LABEL: Record<string, string> = {
  MTN_MONEY: "MTN MoMo",
  MOOV_MONEY: "Moov Money",
  CELTIIS_CASH: "Celtiis Cash",
};

export const DISPUTE_REASON_LABEL: Record<string, string> = {
  WORK_NOT_DELIVERED: "Travail non livré",
  POOR_QUALITY: "Qualité insuffisante",
  SCOPE_CHANGE: "Changement de périmètre",
  COMMUNICATION: "Problème de communication",
  OTHER: "Autre motif",
};

/** Temps relatif simple : "il y a 3 jours". */
export function timeAgo(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "à l'instant";
  if (mins < 60) return `il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `il y a ${days} j`;
  const months = Math.floor(days / 30);
  if (months < 12) return `il y a ${months} mois`;
  return `il y a ${Math.floor(months / 12)} an(s)`;
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
}
