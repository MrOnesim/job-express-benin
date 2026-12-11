import { prisma } from "@/lib/prisma";
import { handler, ok, conflict, parseBody } from "@/lib/api";
import { createSessionToken, hashPassword, setSessionCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";

export const POST = handler(async (req: Request) => {
  const data = await parseBody(req, registerSchema);

  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw conflict("Un compte existe déjà avec cet email");

  const user = await prisma.user.create({
    data: {
      email: data.email,
      passwordHash: await hashPassword(data.password),
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      role: data.role,
      company: data.company || null,
      city: data.city,
      headline: data.role === "EMPLOYER" ? "Employeur sur Job Express" : "Candidat sur Job Express",
    },
  });

  const token = await createSessionToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    name: `${user.firstName} ${user.lastName}`,
    tokenVersion: user.tokenVersion,
  });
  await setSessionCookie(token);

  return ok(
    { user: { id: user.id, email: user.email, role: user.role, name: `${user.firstName} ${user.lastName}` } },
    201
  );
});
