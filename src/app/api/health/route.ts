import { prisma } from "@/lib/prisma";
import { ok } from "@/lib/api";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** GET — sonde de santé (DB incluse). */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok({
      status: "ok",
      database: "connected",
      app: "job-express-benin",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[health]", err);
    return NextResponse.json(
      { status: "degraded", database: "unreachable", timestamp: new Date().toISOString() },
      { status: 503 }
    );
  }
}
