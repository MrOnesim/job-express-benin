import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";
import { getSession, type SessionPayload } from "@/lib/auth";

/** Réponse d'erreur normalisée. */
export function fail(status: number, message: string, details?: unknown) {
  return NextResponse.json({ error: message, details }, { status });
}

/** Réponse de succès normalisée. */
export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

/** Enveloppe un handler : erreurs Zod / inattendues → réponses propres. */
export function handler<T extends unknown[]>(
  fn: (...args: T) => Promise<NextResponse>
): (...args: T) => Promise<NextResponse> {
  return async (...args: T) => {
    try {
      return await fn(...args);
    } catch (err) {
      // Laisse passer les erreurs de contrôle-flow de Next (dynamic usage, redirection…)
      if (err && typeof err === "object" && "digest" in err) throw err;
      if (err instanceof ZodError) {
        return fail(422, "Données invalides", err.flatten().fieldErrors);
      }
      if (err instanceof ApiError) {
        return fail(err.status, err.message);
      }
      console.error("[API]", err);
      return fail(500, "Erreur interne du serveur");
    }
  };
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const badRequest = (m: string) => new ApiError(400, m);
export const unauthorized = (m = "Connexion requise") => new ApiError(401, m);
export const forbidden = (m = "Accès refusé") => new ApiError(403, m);
export const notFound = (m = "Ressource introuvable") => new ApiError(404, m);
export const conflict = (m: string) => new ApiError(409, m);

/** Exige une session valide, sinon lève 401. */
export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) throw unauthorized();
  return session;
}

/** Exige un rôle précis. */
export async function requireRole(...roles: SessionPayload["role"][]): Promise<SessionPayload> {
  const session = await requireSession();
  if (!roles.includes(session.role)) throw forbidden();
  return session;
}

/** Valide un corps JSON avec un schéma Zod. */
export async function parseBody<S extends ZodSchema>(req: Request, schema: S): Promise<S["_output"]> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw badRequest("Corps JSON invalide");
  }
  return schema.parse(raw);
}
