import { getActiveSession } from "@/lib/api";
import { handler, ok, unauthorized } from "@/lib/api";

export const GET = handler(async () => {
  const session = await getActiveSession();
  if (!session) throw unauthorized("Session invalide ou compte suspendu");
  return ok({ user: session });
});
