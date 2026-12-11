import { prisma } from "@/lib/prisma";
import { handler, ok, unauthorized, parseBody } from "@/lib/api";
import { createSessionToken, setSessionCookie, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";

export const POST = handler(async (req: Request) => {
  const { email, password } = await parseBody(req, loginSchema);

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw unauthorized("Email ou mot de passe incorrect");

  if (user.isBanned) throw unauthorized("Ce compte a été suspendu par la modération");

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) throw unauthorized("Email ou mot de passe incorrect");

  const token = await createSessionToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: `${user.firstName} ${user.lastName}`,
    tokenVersion: user.tokenVersion,
  });
  await setSessionCookie(token);

  return ok({
    user: { id: user.id, email: user.email, role: user.role, name: `${user.firstName} ${user.lastName}` },
  });
});
