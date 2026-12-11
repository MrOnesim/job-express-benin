import { getSession } from "@/lib/auth";
import { handler, ok, unauthorized } from "@/lib/api";

export const GET = handler(async () => {
  const session = await getSession();
  if (!session) throw unauthorized();
  return ok({ user: session });
});
