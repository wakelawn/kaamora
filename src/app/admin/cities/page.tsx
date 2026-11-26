import { db } from "@/lib/db";
import { CityManager } from "../city-manager";

export default async function AdminCitiesPage() {
  const cities = await db.city.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { localities: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Cities</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          KAAMORA&apos;s city system is configurable — enable new cities with their localities and center
          coordinates. Geospatial matching activates immediately.
        </p>
      </div>
      <CityManager
        cities={cities.map((c) => ({ id: c.id, name: c.name, state: c.state, localities: c._count.localities }))}
      />
    </div>
  );
}
