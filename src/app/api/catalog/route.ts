import { db } from "@/lib/db";
import { ok, handleRouteError } from "@/lib/api";

/** Public catalogue: active cities + localities, and service categories with services. */
export async function GET() {
  try {
    const [cities, categories] = await Promise.all([
      db.city.findMany({
        where: { isActive: true },
        include: { localities: { select: { id: true, name: true, lat: true, lng: true } } },
        orderBy: { name: "asc" },
      }),
      db.serviceCategory.findMany({
        where: { isActive: true },
        include: { services: { where: { isActive: true }, orderBy: { name: "asc" } } },
        orderBy: { sortOrder: "asc" },
      }),
    ]);
    return ok({ cities, categories });
  } catch (err) {
    return handleRouteError(err);
  }
}
