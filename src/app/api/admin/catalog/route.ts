import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { ok, fail, forbidden, handleRouteError } from "@/lib/api";
import { audit } from "@/lib/audit";
import { z } from "zod";

const categorySchema = z.object({
  action: z.enum(["CREATE", "UPDATE", "TOGGLE"]),
  id: z.string().optional(),
  name: z.string().min(2).max(60).optional(),
  description: z.string().max(400).optional(),
  basePriceFrom: z.coerce.number().int().min(0).optional(),
  icon: z.string().max(40).optional(),
  isActive: z.boolean().optional(),
});

const citySchema = z.object({
  action: z.literal("CREATE_CITY"),
  name: z.string().min(2).max(60),
  state: z.string().min(2).max(60),
  centerLat: z.coerce.number().min(-90).max(90),
  centerLng: z.coerce.number().min(-180).max(180),
  localities: z.array(z.object({ name: z.string().min(2).max(60), lat: z.coerce.number(), lng: z.coerce.number() })).min(1),
});

export async function POST(req: NextRequest) {
  try {
    const admin = await requireRole("ADMIN");
    if (!admin) return forbidden("Admins only.");
    const body = await req.json();

    if (body.action === "CREATE_CITY") {
      const data = citySchema.parse(body);
      const city = await db.city.create({
        data: {
          name: data.name,
          state: data.state,
          centerLat: data.centerLat,
          centerLng: data.centerLng,
          localities: { create: data.localities },
        },
      });
      await audit({ actorUserId: admin.id, action: "CITY_CREATED", entityType: "city", entityId: city.id, metadata: { name: city.name } });
      return ok({ city }, { status: 201 });
    }

    const data = categorySchema.parse(body);

    if (data.action === "CREATE") {
      if (!data.name) return fail("Name is required.", 422);
      const slug = data.name.toLowerCase().trim().replaceAll(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const exists = await db.serviceCategory.findUnique({ where: { slug } });
      if (exists) return fail("A category with this name already exists.", 409);
      const category = await db.serviceCategory.create({
        data: {
          name: data.name,
          slug,
          description: data.description ?? "",
          icon: data.icon ?? "wrench",
          basePriceFrom: data.basePriceFrom ?? 150,
          sortOrder: (await db.serviceCategory.count()) + 1,
        },
      });
      await audit({ actorUserId: admin.id, action: "CATEGORY_CREATED", entityType: "service_category", entityId: category.id, metadata: { name: category.name } });
      return ok({ category }, { status: 201 });
    }

    if (data.action === "UPDATE" || data.action === "TOGGLE") {
      if (!data.id) return fail("id required.", 422);
      const category = await db.serviceCategory.findUnique({ where: { id: data.id } });
      if (!category) return fail("Category not found.", 404);
      const updated = await db.serviceCategory.update({
        where: { id: category.id },
        data: {
          ...(data.action === "UPDATE" && data.name ? { name: data.name } : {}),
          ...(data.action === "UPDATE" && data.description !== undefined ? { description: data.description } : {}),
          ...(data.action === "UPDATE" && data.basePriceFrom !== undefined ? { basePriceFrom: data.basePriceFrom } : {}),
          ...(data.action === "TOGGLE" ? { isActive: !category.isActive } : {}),
        },
      });
      await audit({ actorUserId: admin.id, action: `CATEGORY_${data.action}`, entityType: "service_category", entityId: category.id });
      return ok({ category: updated });
    }

    return fail("Unknown action.", 422);
  } catch (err) {
    return handleRouteError(err);
  }
}
