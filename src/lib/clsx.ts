/** Concatène des classes conditionnelles sans dépendance externe. */
export function clsx(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}
