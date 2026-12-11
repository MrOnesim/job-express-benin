import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handler, ok, notFound, requireRole, parseBody } from "@/lib/api";

const patchSchema = z.object({
  featured: z.boolean().optional(),
  status: z.enum(["PUBLISHED", "CLOSED"]).optional(),
});

/** PATCH — modération d'une annonce (admin). */
export const PATCH = handler(
  async (req: Request, { params }: { params: { id: string } }) => {
    await requireRole("ADMIN");
    const data = await parseBody(req, patchSchema);

    const existing = await prisma.job.findUnique({ where: { id: params.id }, select: { id: true } });
    if (!existing) throw notFound("Annonce introuvable");

    const job = await prisma.job.update({
      where: { id: params.id },
      data: {
        ...(data.featured !== undefined ? { featured: data.featured } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
      select: { id: true, status: true, featured: true },
    });

    return ok(job);
  }
);
