import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError } from "@/lib/api";
import { z } from "zod";

const profileSchema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().min(10).max(15).regex(/^[+\d][\d\s-]+$/, "Invalid phone"),
  cityId: z.string().optional().nullable(),
});

export async function PUT(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const body = profileSchema.parse(await req.json());

    const updated = await db.user.update({
      where: { id: user.id },
      data: { name: body.name, phone: body.phone, cityId: body.cityId ?? null },
    });
    return ok({ user: { id: updated.id, name: updated.name } });
  } catch (err) {
    return handleRouteError(err);
  }
}
