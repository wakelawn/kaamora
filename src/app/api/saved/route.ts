import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    if (user.role !== "CUSTOMER") return fail("Only customers can save professionals.", 403);
    const { professionalId } = await req.json();
    if (typeof professionalId !== "string") return fail("professionalId required.", 422);

    const exists = await db.professionalProfile.findUnique({ where: { id: professionalId } });
    if (!exists) return fail("Professional not found.", 404);

    await db.savedProfessional.upsert({
      where: { userId_professionalId: { userId: user.id, professionalId } },
      create: { userId: user.id, professionalId },
      update: {},
    });
    return ok({ saved: true }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
