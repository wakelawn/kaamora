import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { AdminCharts } from "../charts";
import { MapPin, Users, TrendingUp } from "lucide-react";

export default async function AdminAnalyticsPage() {
  const city = await db.city.findFirst({ where: { isActive: true }, include: { localities: true } });

  const localityData = city
    ? await Promise.all(
        city.localities.map(async (loc) => {
          const [bookings, professionals, underservedFlag] = await Promise.all([
            db.booking.count({ where: { localityId: loc.id } }),
            db.professionalProfile.count({ where: { localityId: loc.id } }),
            Promise.resolve(loc.isUnderserved),
          ]);
          return { id: loc.id, name: loc.name, bookings, professionals, underserved: underservedFlag };
        })
      )
    : [];

  const communityByLocality = city
    ? await db.communityRequest.groupBy({ by: ["localityId"], _count: { id: true } })
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">City Analytics</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Anonymized demand and coverage for {city?.name ?? "—"}, {city?.state ?? ""}. Underserved
          neighbourhoods are flagged locally to guide professional recruitment.
        </p>
      </div>

      <AdminCharts
        bookingsByDay={[]}
        demandByCategory={localityData.map((l) => ({ name: l.name, count: l.bookings }))}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {localityData.map((l) => (
          <Card key={l.name}>
            <CardContent className="p-5">
              <p className="flex items-center justify-between text-sm font-semibold">
                {l.name}
                {l.underserved && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                    Underserved
                  </span>
                )}
              </p>
              <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5"><TrendingUp className="h-3 w-3" /> {l.bookings} bookings (seeded demo)</p>
                <p className="flex items-center gap-1.5"><Users className="h-3 w-3" /> {l.professionals} professionals</p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3 w-3" />{" "}
                  {communityByLocality.find((c) => c.localityId === l.id)?._count.id ?? 0} community groups
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
