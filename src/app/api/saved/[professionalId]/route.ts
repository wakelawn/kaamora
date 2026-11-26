import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, unauthorized, handleRouteError } from "@/lib/api";

type Params = { params: Promise<{ professionalId: string }> };

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const { professionalId } = await params;
    await db.savedProfessional.deleteMany({ where: { userId: user.id, professionalId } });
    return ok({ saved: false });
  } catch (err) {
    return handleRouteError(err);
  }
}
