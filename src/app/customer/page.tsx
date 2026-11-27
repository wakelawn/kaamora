import Link from "next/link";
import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { StatusBadge } from "@/components/services/status-badge";
import { RatingStars } from "@/components/services/rating-stars";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CommunityStatusBadge } from "@/components/services/status-badge";
import {
  CalendarCheck2, Sparkles, Users2, ArrowRight, Bell, MapPin, Clock, Wrench, PlusCircle,
} from "lucide-react";
import { ACTIVE_BOOKING_STATUSES } from "@/features/bookings/list";

export default async function CustomerOverviewPage() {
  const dash = await getDashboardUser("CUSTOMER");
  if (!dash) redirect("/login");
  const user = dash.user;

  const [upcoming, recentActivity, communityBookings, notifications, recommendedCategories, nearProfessionals] =
    await Promise.all([
      db.booking.findMany({
        where: { customerId: user.id, status: { in: ACTIVE_BOOKING_STATUSES } },
        orderBy: { createdAt: "desc" },
        take: 4,
        include: {
          service: { select: { name: true } },
          professional: { include: { user: { select: { name: true } } } },
        },
      }),
      db.booking.findMany({
        where: { customerId: user.id },
        orderBy: { updatedAt: "desc" },
        take: 5,
        include: { service: { select: { name: true } } },
      }),
      db.communityParticipant.findMany({
        where: { userId: user.id },
        take: 3,
        include: {
          request: { include: { category: { select: { name: true } }, locality: { select: { name: true } } } },
        },
      }),
      db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
      db.serviceCategory.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, take: 3 }),
      db.professionalProfile.findMany({
        where: { verificationStatus: "VERIFIED", user: { isActive: true } },
        orderBy: [{ avgRating: "desc" }, { completedJobsCount: "desc" }],
        take: 3,
        include: { user: { select: { name: true, avatarUrl: true } }, locality: { select: { name: true } }, skills: { include: { category: { select: { name: true } } } } },
      }),
    ]);

  return (
    <div className="space-y-6">
      {/* Greeting + quick actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-olive-line bg-olive-deep p-5 text-cream shadow-sm sm:p-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-cream">Welcome back, {user.name.split(" ")[0]}</h2>
          <p className="mt-1 text-sm text-cream/75">
            {upcoming.length > 0
              ? `You have ${upcoming.length} active service ${upcoming.length === 1 ? "request" : "requests"}.`
              : "No active requests — what can we fix for you today?"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/customer/services">
            <Button size="sm" className="font-semibold"><PlusCircle className="mr-1.5 h-4 w-4" /> Book a service</Button>
          </Link>
          <Link href="/customer/fixnow">
            <Button size="sm" variant="outline" className="border-lime-soft/40 bg-transparent text-lime-soft hover:bg-olive-hover hover:text-lime-soft">
              <Sparkles className="mr-1.5 h-4 w-4" /> Urgent repair
            </Button>
          </Link>
        </div>
      </div>

      {/* Upcoming bookings */}
      <section aria-labelledby="upcoming-heading">
        <div className="flex items-center justify-between">
          <h3 id="upcoming-heading" className="text-sm font-semibold text-olive-deep">
            Upcoming bookings
          </h3>
          <Link href="/customer/bookings" className="text-xs font-semibold text-olive-forest hover:underline">
            View all
          </Link>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {upcoming.map((b) => (
            <Card key={b.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{b.service.name}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" /> {b.addressText}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {b.professional ? `Professional: ${b.professional.user.name}` : "Awaiting professional acceptance"}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <Link
                  href={`/customer/bookings/${b.id}`}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-olive-forest hover:underline"
                >
                  Open booking <ArrowRight className="h-3 w-3" />
                </Link>
              </CardContent>
            </Card>
          ))}
          {upcoming.length === 0 && (
            <Card className="md:col-span-2">
              <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
                <Wrench className="h-8 w-8 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">No active bookings. Book a service to see it here.</p>
                <Link href="/customer/services"><Button size="sm">Find Services</Button></Link>
              </CardContent>
            </Card>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent activity */}
        <section aria-labelledby="activity-heading">
          <h3 id="activity-heading" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Recent activity
          </h3>
          <Card className="mt-3">
            <CardContent className="p-0">
              <ul className="divide-y divide-border">
                {recentActivity.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{b.service.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(b.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {b.code}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </li>
                ))}
                {recentActivity.length === 0 && (
                  <li className="px-4 py-6 text-sm text-muted-foreground">Nothing yet — your booking history will appear here.</li>
                )}
              </ul>
            </CardContent>
          </Card>
        </section>

        {/* Notifications */}
        <section aria-labelledby="notif-heading">
          <h3 id="notif-heading" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Notifications
          </h3>
          <Card className="mt-3">
            <CardContent className="p-0">
              <ul className="divide-y divide-border">
                {notifications.map((n) => (
                  <li key={n.id} className="flex items-start gap-3 px-4 py-3">
                    <Bell className={`mt-0.5 h-4 w-4 shrink-0 ${n.isRead ? "text-muted-foreground/40" : "text-olive-forest"}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{n.body}</p>
                      {n.linkUrl && (
                        <Link href={n.linkUrl} className="mt-1 inline-block text-xs font-semibold text-olive-forest hover:underline">
                          Open
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
                {notifications.length === 0 && (
                  <li className="px-4 py-6 text-sm text-muted-foreground">No notifications.</li>
                )}
              </ul>
            </CardContent>
          </Card>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Community bookings */}
        <section aria-labelledby="community-heading">
          <h3 id="community-heading" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Active community bookings
          </h3>
          <Card className="mt-3">
            <CardContent className="p-0">
              <ul className="divide-y divide-border">
                {communityBookings.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{p.request.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.request.category.name} · {p.request.locality.name} · {p.request.currentParticipants}/{p.request.targetParticipants} joined
                      </p>
                    </div>
                    <CommunityStatusBadge status={p.request.status} />
                  </li>
                ))}
                {communityBookings.length === 0 && (
                  <li className="flex flex-col items-center gap-3 px-4 py-6 text-center">
                    <p className="text-sm text-muted-foreground">Not part of any group yet — join neighbours and save together.</p>
                    <Link href="/customer/community">
                      <Button size="sm" variant="outline"><Users2 className="mr-1.5 h-4 w-4" /> Explore Community Fix</Button>
                    </Link>
                  </li>
                )}
              </ul>
            </CardContent>
          </Card>
        </section>

        {/* Recommended services */}
        <section aria-labelledby="recommended-heading">
          <h3 id="recommended-heading" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Recommended services
          </h3>
          <Card className="mt-3">
            <CardContent className="p-4">
              <div className="space-y-3">
                {recommendedCategories.map((c) => (
                  <Link
                    key={c.id}
                    href={`/services?category=${c.slug}`}
                    className="flex items-center justify-between rounded-lg border border-border p-3 transition-colors hover:border-lime-brand hover:bg-lime-tint/40"
                  >
                    <div>
                      <p className="text-sm font-medium">{c.name}</p>
                      <p className="text-xs text-muted-foreground">from ₹{c.basePriceFrom}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>
      </div>

      {/* Nearby professionals */}
      <section aria-labelledby="nearby-heading">
        <h3 id="nearby-heading" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Nearby professionals
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {nearProfessionals.map((p) => (
            <Link key={p.id} href={`/professionals/${p.id}`} className="group">
              <Card className="h-full transition-colors group-hover:border-lime-brand">
                <CardContent className="p-4">
                  <p className="text-sm font-semibold">{p.user.name}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{p.headline}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <RatingStars rating={p.avgRating} count={p.ratingCount} />
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" /> {p.locality?.name}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
