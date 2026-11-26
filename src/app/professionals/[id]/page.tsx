import { NextRequest } from "next/server";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { MarketingNav, type NavUser } from "@/components/marketing/nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RatingStars } from "@/components/services/rating-stars";
import { VerificationBadge } from "@/components/services/status-badge";
import { QrCode, MapPin, CalendarDays, Camera } from "lucide-react";

export const dynamic = "force-dynamic";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function ProfessionalProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  const navUser: NavUser =
    session && (session.role === "CUSTOMER" || session.role === "PROFESSIONAL" || session.role === "ADMIN")
      ? { name: session.name, role: session.role }
      : null;

  const profile = await db.professionalProfile.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, avatarUrl: true, city: { select: { name: true } } } },
      locality: { select: { name: true } },
      skills: { include: { category: { select: { name: true, slug: true, basePriceFrom: true } } } },
      portfolio: true,
      availability: { where: { isEnabled: true }, orderBy: { weekday: "asc" } },
      reviews: {
        take: 10,
        orderBy: { createdAt: "desc" },
        include: { customer: { select: { name: true } } },
      },
    },
  });
  if (!profile) notFound();

  const initials = profile.user.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav user={navUser} />
      <main className="flex-1">
        {/* header */}
        <section className="bg-olive-deep py-10 text-cream">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-6 px-4 sm:px-6">
            <Avatar className="h-20 w-20 border-2 border-lime-brand">
              <AvatarImage src={profile.user.avatarUrl ?? undefined} alt={profile.user.name} />
              <AvatarFallback className="bg-olive-forest text-xl">{initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{profile.user.name}</h1>
                <VerificationBadge status={profile.verificationStatus} className="bg-cream" />
                {profile.isOnline && (
                  <span className="flex items-center gap-1.5 text-xs font-medium text-lime-soft">
                    <span className="h-1.5 w-1.5 rounded-full bg-lime-brand" /> Online now
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-sm text-cream/75">{profile.headline}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-cream/60">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-lime-brand" />
                  {profile.locality?.name ?? "Jorhat"} · {profile.serviceRadiusKm} km radius
                </span>
                <span>{profile.experienceYears} years experience</span>
                <span>{profile.completedJobsCount} jobs completed</span>
                <RatingStars rating={profile.avgRating} count={profile.ratingCount} />
              </div>
            </div>
            <a
              href={`/p/${profile.passportCode}`}
              className="flex items-center gap-2 rounded-xl border border-olive-line bg-olive-hover px-4 py-3 text-xs font-semibold text-soft-lime transition-colors hover:bg-olive-forest"
            >
              <QrCode className="h-5 w-5 text-lime-brand" />
              Digital Passport
            </a>
          </div>
        </section>

        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-8">
            {/* about + skills */}
            <section aria-label="About">
              <h2 className="text-lg font-semibold">About</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {profile.bio || "This professional hasn't added a bio yet."}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {profile.skills.map((s) => (
                  <Badge key={s.id} variant="outline" className="bg-lime-tint text-olive-forest">
                    {s.category.name} · {s.experienceYears}y
                  </Badge>
                ))}
              </div>
            </section>

            {/* indicative pricing */}
            <section aria-label="Indicative pricing">
              <h2 className="text-lg font-semibold">Indicative labour pricing</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {profile.skills.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
                    <a href={`/services?category=${s.category.slug}`} className="text-sm font-medium hover:underline">
                      {s.category.name}
                    </a>
                    <span className="text-sm font-semibold text-olive-forest">from ₹{s.category.basePriceFrom}</span>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Starting prices reflect the category base — the final quotation depends on the actual work.
              </p>
            </section>

            {/* work gallery */}
            {profile.portfolio.length > 0 && (
              <section aria-label="Work gallery">
                <h2 className="text-lg font-semibold">Work gallery</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {profile.portfolio.map((item) => (
                    <div key={item.id} className="rounded-xl border border-dashed border-border bg-muted/40 p-5">
                      <p className="flex items-center gap-2 text-sm font-medium">
                        <Camera className="h-4 w-4 text-olive-forest" /> {item.caption}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">Photo reference (demo build)</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* reviews */}
            <section aria-label="Reviews">
              <h2 className="text-lg font-semibold">Customer reviews</h2>
              {profile.reviews.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
                  No reviews yet — be the first to book and review this professional.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {profile.reviews.map((r) => (
                    <Card key={r.id}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <RatingStars rating={r.rating} />
                          <span className="text-xs text-muted-foreground">
                            {new Date(r.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed">{r.comment || "—"}</p>
                        <p className="mt-2 text-xs text-muted-foreground">— {r.customer.name}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* sidebar: availability + book */}
          <aside className="space-y-5">
            <Card>
              <CardContent className="p-5">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <CalendarDays className="h-4 w-4 text-olive-forest" /> Availability
                </h3>
                <ul className="mt-3 space-y-1.5">
                  {profile.availability.length === 0 ? (
                    <li className="text-sm text-muted-foreground">Availability not published yet.</li>
                  ) : (
                    profile.availability.map((a) => (
                      <li key={a.id} className="flex items-center justify-between text-sm">
                        <span className="font-medium">{WEEKDAYS[a.weekday]}</span>
                        <span className="text-muted-foreground">
                          {fmtMinute(a.startMinute)} – {fmtMinute(a.endMinute)}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </CardContent>
            </Card>

            <Card className="bg-olive-deep text-cream">
              <CardContent className="p-5">
                <h3 className="text-sm font-semibold text-lime-soft">Ready to book?</h3>
                <p className="mt-2 text-xs leading-relaxed text-cream/70">
                  Pick a service from this professional&apos;s categories, describe your problem and get a
                  quotation before anything is scheduled.
                </p>
                <a
                  href={`/services?${profile.skills.map((s) => `category=${s.category.slug}`).join("&")}`}
                  className="mt-4 inline-flex w-full items-center justify-center rounded-md bg-lime-brand px-4 py-2.5 text-sm font-semibold text-olive-deep transition-colors hover:bg-lime-bright"
                >
                  Book a service
                </a>
              </CardContent>
            </Card>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function fmtMinute(minute: number): string {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  return `${h}:${m.toString().padStart(2, "0")}`;
}
