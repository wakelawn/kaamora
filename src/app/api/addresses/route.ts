import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getActiveUser } from "@/lib/auth";
import { ok, fail, unauthorized, handleRouteError } from "@/lib/api";
import { z } from "zod";

const addressSchema = z.object({
  label: z.string().min(1).max(40).default("Home"),
  line1: z.string().min(6).max(300),
  cityId: z.string().min(1),
  localityId: z.string().min(1).optional().nullable(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  isDefault: z.boolean().optional(),
});

export async function GET() {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const addresses = await db.customerAddress.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
    return ok({ addresses });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getActiveUser();
    if (!user) return unauthorized();
    const body = addressSchema.parse(await req.json());

    const locality = body.localityId
      ? await db.locality.findUnique({ where: { id: body.localityId } })
      : null;
    if (body.localityId && !locality) return fail("Unknown locality.", 422);

    const count = await db.customerAddress.count({ where: { userId: user.id } });
    const address = await db.customerAddress.create({
      data: {
        userId: user.id,
        label: body.label,
        line1: body.line1,
        cityId: body.cityId,
        localityId: body.localityId ?? null,
        lat: body.lat ?? locality?.lat ?? 26.7509,
        lng: body.lng ?? locality?.lng ?? 94.2037,
        isDefault: body.isDefault ?? count === 0,
      },
    });
    return ok({ address }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
