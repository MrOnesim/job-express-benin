import { prisma } from "@/lib/prisma";
import { handler, ok, requireSession } from "@/lib/api";

/** GET /api/applications — mes candidatures. */
export const GET = handler(async () => {
  const session = await requireSession();

  const applications = await prisma.application.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    include: {
      job: { select: { slug: true, title: true, type: true, status: true, city: true, budget: true } },
    },
  });

  return ok({ applications, total: applications.length });
});
