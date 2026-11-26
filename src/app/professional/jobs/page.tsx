import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { haversineKm } from "@/lib/geo";
import { ProfessionalJobActions } from "@/features/professionals/job-actions";
import { Inbox, MapPin, Wrench } from "lucide-react";
import { CATEGORY_ICONS } from "@/lib/category-icons";

export default async function ProfessionalJobsPage() {
  const dash = await getDashboardUser("PROFESSIONAL");
  if (!dash) redirect("/login");
  const profile = dash.user.professionalProfile!;
  const skillCategoryIds = (await db.professionalSkill.findMany({ where: { professionalId: profile.id } })).map((s) => s.categoryId);

  const requests = await db.booking.findMany({
    where: { professionalId: null, status: "REQUESTED", categoryId: { in: skillCategoryIds.length ? skillCategoryIds : ["-"] } },
    orderBy: { createdAt: "desc" },
    take: 40,
    include: {
      service: { select: { name: true } },
      category: { select: { name: true, icon: true } },
      customer: { select: { name: true } },
    },
  });

  // Rank by distance from the professional's base
  const jobs = requests
    .map((b) => ({
      ...b,
      distanceKm: profile.lat != null ? Math.round(haversineKm(profile.lat, profile.lng!, b.lat, b.lng) * 10) / 10 : null,
    }))
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Available Jobs</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Open requests matching your skills, ranked by distance. Accept to start the quotation flow —
          the customer sees your quotation before work begins.
        </p>
      </div>

      {jobs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <Inbox className="h-8 w-8 text-muted-foreground/40" />
            <p className="font-semibold">No open requests right now</p>
            <p className="max-w-md text-sm text-muted-foreground">
              New requests arrive as notifications the moment customers book in your categories. Stay online
              and keep your service radius generous.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {jobs.map((b) => {
            const Icon = CATEGORY_ICONS[b.category.icon] ?? Wrench;
            return (
              <Card key={b.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        <Icon className="h-4 w-4 text-olive-forest" /> {b.service.name}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">{b.code} · {b.category.name}</p>
                    </div>
                    {b.distanceKm != null && (
                      <span className="flex items-center gap-1 rounded-full bg-lime-tint px-2.5 py-1 text-[11px] font-semibold text-olive-forest">
                        <MapPin className="h-3 w-3" /> {b.distanceKm} km
                      </span>
                    )}
                  </div>
                  <p className="mt-3 rounded-lg bg-muted/60 p-3 text-sm leading-relaxed">{b.problemDescription}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {b.addressText} · requested {new Date(b.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </p>
                  <div className="mt-4">
                    <ProfessionalJobActions bookingId={b.id} status={b.status} code={b.code} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
