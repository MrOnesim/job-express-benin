import { prisma } from "@/lib/prisma";
import { handler, ok } from "@/lib/api";
import { clearSessionCookie, getSession } from "@/lib/auth";

export const POST = handler(async () => {
  // Révoque côté serveur tous les JWT émis avant cet instant.
  const session = await getSession();
  if (session) {
    await prisma.user
      .update({
        where: { id: session.userId },
        data: { tokenVersion: { increment: 1 } },
      })
      .catch(() => undefined);
  }
  await clearSessionCookie();
  return ok({ success: true });
});
