import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, forbidden, handleRouteError } from "@/lib/api";

export async function PUT(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return fail("Sign in first.", 401);
    if (user.role !== "PROFESSIONAL" || !user.professionalProfile) return forbidden();
    const { isOnline } = await req.json();
    if (typeof isOnline !== "boolean") return fail("isOnline must be boolean.", 422);
    await db.professionalProfile.update({
      where: { id: user.professionalProfile.id },
      data: { isOnline },
    });
    return ok({ isOnline });
  } catch (err) {
    return handleRouteError(err);
  }
}
