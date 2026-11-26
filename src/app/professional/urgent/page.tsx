import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { haversineKm } from "@/lib/geo";
import { UrgentActions } from "@/features/professionals/urgent-actions";
import { UrgentStatusBadge } from "@/components/services/status-badge";
import { Siren, MapPin } from "lucide-react";

export default async function ProfessionalUrgentPage() {
  const dash = await getDashboardUser("PROFESSIONAL");
  if (!dash) redirect("/login");
  const profile = dash.user.professionalProfile!;

  const skillCategoryIds = (await db.professionalSkill.findMany({ where: { professionalId: profile.id } })).map((s) => s.categoryId);
  const [openRaw, mine] = await Promise.all([
    db.urgentRequest.findMany({
      where: { status: "OPEN", categoryId: { in: skillCategoryIds.length ? skillCategoryIds : ["-"] } },
      include: { category: { select: { name: true } }, locality: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    db.urgentRequest.findMany({
      where: { acceptedProfessionalId: profile.id },
      include: { category: { select: { name: true } }, booking: { select: { id: true, code: true } } },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const open = openRaw
    .map((u) => ({
      ...u,
      distanceKm: profile.lat != null ? Math.round(haversineKm(profile.lat, profile.lng!, u.lat, u.lng) * 10) / 10 : null,
    }))
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Siren className="h-5 w-5 text-lime-brand" /> Urgent Requests (FixNow)
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          First professional to accept wins the job — acceptance is race-safe and exclusive. The customer
          gets your estimated arrival window instantly.
        </p>
      </div>

      <section aria-labelledby="open-urgent">
        <h3 id="open-urgent" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Open near you</h3>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {open.map((u) => (
            <Card key={u.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold">{u.category.name} <span className="text-xs text-muted-foreground">· {u.code}</span></p>
                  {u.distanceKm != null && (
                    <span className="rounded-full bg-lime-tint px-2.5 py-1 text-[11px] font-semibold text-olive-forest">{u.distanceKm} km</span>
                  )}
                </div>
                <p className="mt-2 rounded-lg bg-muted/60 p-3 text-sm leading-relaxed">{u.description}</p>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3" /> {u.addressText}
                </p>
                <div className="mt-4">
                  <UrgentActions id={u.id} status={u.status} />
                </div>
              </CardContent>
            </Card>
          ))}
          {open.length === 0 && (
            <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground md:col-span-2">
              No open urgent requests in your categories right now.
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="my-urgent">
        <h3 id="my-urgent" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Your accepted urgent jobs</h3>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {mine.map((u) => (
            <Card key={u.id}>
              <CardContent className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{u.category.name} <span className="text-xs text-muted-foreground">· {u.code}</span></p>
                  <UrgentStatusBadge status={u.status} />
                </div>
                <p className="mt-2 text-sm">{u.description}</p>
                {u.booking && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Linked booking {u.booking.code} — continue the quotation flow in{" "}
                    <a href="/professional/my-jobs" className="font-semibold text-olive-forest underline">My Jobs</a>.
                  </p>
                )}
                <div className="mt-4">
                  <UrgentActions id={u.id} status={u.status} />
                </div>
              </CardContent>
            </Card>
          ))}
          {mine.length === 0 && (
            <p className="rounded-xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground md:col-span-2">
              You haven&apos;t accepted any urgent jobs yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
