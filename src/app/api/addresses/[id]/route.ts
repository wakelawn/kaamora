import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, unauthorized, handleRouteError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const { id } = await params;
    await db.customerAddress.deleteMany({ where: { id, userId: user.id } });
    return ok({ deleted: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
