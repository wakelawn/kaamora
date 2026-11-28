import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/services/status-badge";
import { VerificationBadge } from "@/components/services/status-badge";
import { RatingStars } from "@/components/services/rating-stars";
import { OnlineToggle } from "@/features/professionals/online-toggle";
import {
  CalendarCheck2, FolderOpen, Inbox, CheckCircle2, Coins, Star, Gauge, MapPin, ArrowRight,
} from "lucide-react";
import Link from "next/link";

export default async function ProfessionalOverviewPage() {
  const dash = await getDashboardUser("PROFESSIONAL");
  if (!dash) redirect("/login");
  const profile = dash.user.professionalProfile!;
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart.getTime() + 86400000);

  const skillRows = await db.professionalSkill.findMany({
    where: { professionalId: profile.id },
    select: { categoryId: true },
  });
  const skillCategoryIds = skillRows.map((s) => s.categoryId);

  const [todayAppointments, activeJobs, pendingRequests, completedCount, earningsAgg, newRequests] =
    await Promise.all([
      db.booking.count({
        where: { professionalId: profile.id, status: { in: ["SCHEDULED", "RESCHEDULED", "PROFESSIONAL_EN_ROUTE"] }, scheduledAt: { gte: todayStart, lt: todayEnd } },
      }),
      db.booking.count({ where: { professionalId: profile.id, status: { in: ["ACCEPTED", "QUOTATION_SUBMITTED", "QUOTATION_APPROVED", "PROFESSIONAL_EN_ROUTE", "IN_PROGRESS"] } } }),
      db.booking.count({ where: { professionalId: null, status: "REQUESTED", categoryId: { in: skillCategoryIds } } }),
      db.booking.count({ where: { professionalId: profile.id, status: { in: ["COMPLETED", "PAYMENT_CONFIRMED", "REVIEWED"] } } }),
      db.payment.aggregate({ where: { payeeId: dash.user.id, status: "PAID" }, _sum: { amount: true } }),
      db.booking.findMany({
        where: { professionalId: null, status: "REQUESTED", categoryId: { in: skillCategoryIds } },
        orderBy: { createdAt: "desc" },
        take: 4,
        include: { service: { select: { name: true } }, customer: { select: { name: true } } },
      }),
    ]);

  const completion = Math.min(
    100,
    40 +
      (profile.bio ? 15 : 0) +
      (profile.verificationStatus === "VERIFIED" ? 25 : profile.verificationStatus === "PENDING" ? 10 : 0) +
      (profile.lat != null ? 10 : 0) +
      (profile.completedJobsCount > 0 ? 10 : 0)
  );

  const cards = [
    { label: "Today's appointments", value: todayAppointments, Icon: CalendarCheck2, href: "/professional/calendar" },
    { label: "Active jobs", value: activeJobs, Icon: FolderOpen, href: "/professional/my-jobs" },
    { label: "New requests", value: pendingRequests, Icon: Inbox, href: "/professional/jobs" },
    { label: "Completed jobs", value: completedCount, Icon: CheckCircle2, href: "/professional/my-jobs" },
    { label: "Confirmed earnings", value: `₹${earningsAgg._sum.amount ?? 0}`, Icon: Coins, href: "/professional/earnings" },
    { label: "Avg rating", value: profile.ratingCount ? `${profile.avgRating.toFixed(1)} ★ (${profile.ratingCount})` : "New", Icon: Star, href: "/professional/reviews" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-olive-line bg-olive-deep p-5 text-cream shadow-sm sm:p-6">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-lime-brand/30 bg-olive-hover px-2.5 py-0.5 text-xs font-medium text-lime-soft">
            <span className={profile.isOnline ? "h-2 w-2 rounded-full bg-lime-brand" : "h-2 w-2 rounded-full bg-cream/40"} />
            {profile.isOnline ? "Online · Receiving requests" : "Offline"}
          </span>
          <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-cream">Namaskar, {dash.user.name.split(" ")[0]}</h2>
          <p className="mt-1 text-sm text-cream/75">
            {profile.isOnline ? "New customer requests in your service area will appear below." : "Go online to receive new job requests and FixNow alerts."}
          </p>
        </div>
        <OnlineToggle initial={profile.isOnline} />
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((c) => (
          <Link key={c.label} href={c.href}>
            <Card className="h-full border-border bg-card transition-colors hover:border-olive-forest">
              <CardContent className="p-4">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-lime-tint text-olive-forest">
                  <c.Icon className="h-4 w-4" aria-hidden />
                </span>
                <p className="mt-3 text-xl font-bold tabular-nums text-olive-deep">{c.value}</p>
                <p className="mt-0.5 text-xs leading-tight text-muted-foreground">{c.label}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="new-requests">
          <div className="flex items-center justify-between">
            <h3 id="new-requests" className="text-sm font-semibold text-olive-deep">
              New requests matching your skills
            </h3>
            <Link href="/professional/jobs" className="text-xs font-semibold text-olive-forest hover:underline">View all</Link>
          </div>
          <Card className="mt-3">
            <CardContent className="p-0">
              <ul className="divide-y divide-border">
                {newRequests.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{b.service.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{b.customer.name} · {b.addressText}</p>
                    </div>
                    <Link href="/professional/jobs" className="flex shrink-0 items-center gap-1 text-xs font-semibold text-olive-forest hover:underline">
                      Open <ArrowRight className="h-3 w-3" />
                    </Link>
                  </li>
                ))}
                {newRequests.length === 0 && (
                  <li className="px-4 py-6 text-sm text-muted-foreground">No new requests right now.</li>
                )}
              </ul>
            </CardContent>
          </Card>
        </section>

        <section aria-labelledby="profile-status">
          <h3 id="profile-status" className="text-sm font-semibold text-olive-deep">
            Profile status
          </h3>
          <Card className="mt-3">
            <CardContent className="space-y-4 p-5">
              <div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">Profile completion</span>
                  <span>{completion}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-border">
                  <div className="h-full bg-lime-brand" style={{ width: `${completion}%` }} />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <VerificationBadge status={profile.verificationStatus} />
                <RatingStars rating={profile.avgRating} count={profile.ratingCount} />
              </div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" /> {profile.locality?.name ?? "—"} · {profile.serviceRadiusKm} km radius
              </p>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Gauge className="h-3 w-3" /> {profile.completedJobsCount} jobs completed on KAAMORA
              </p>
              {profile.verificationStatus === "UNVERIFIED" && (
                <p className="rounded-lg bg-lime-tint p-3 text-xs text-olive-forest">
                  Upload verification documents from Settings to earn the verified badge — verified professionals
                  receive more requests.
                </p>
              )}
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
