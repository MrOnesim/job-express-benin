/**
 * Utilitaires de slugification (fonctions pures — testées).
 */

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Slug unique : slug de base + suffixe aléatoire court. */
export function uniqueSlug(input: string): string {
  const base = slugify(input) || "annonce";
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base}-${suffix}`;
}
