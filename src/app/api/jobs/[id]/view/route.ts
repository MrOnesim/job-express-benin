import { prisma } from "@/lib/prisma";
import { handler, ok } from "@/lib/api";

/** POST — incrémente le compteur de vues (best effort). */
export const POST = handler(async (_req: Request, { params }: { params: { id: string } }) => {
  await prisma.job
    .update({ where: { id: params.id }, data: { viewsCount: { increment: 1 } } })
    .catch(() => undefined);
  return ok({ success: true });
});
