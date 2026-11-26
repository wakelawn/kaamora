import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { KaamoraLogo } from "@/components/layout/logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { VerificationBadge } from "@/components/services/status-badge";
import { RatingStars } from "@/components/services/rating-stars";
import { IdCard, MapPin, QrCode, ShieldCheck } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * Public-facing Digital Passport profile — /p/[passportCode].
 * Shows professional reputation only. No phone, no home address, no documents.
 */
export default async function PassportPublicPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const profile = await db.professionalProfile.findUnique({
    where: { passportCode: code.toLowerCase() },
    include: {
      user: { select: { name: true, avatarUrl: true, isActive: true } },
      locality: { select: { name: true } },
      skills: { include: { category: { select: { name: true } } } },
      reviews: { take: 8, orderBy: { createdAt: "desc" }, include: { customer: { select: { name: true } } } },
      portfolio: true,
      availability: { where: { isEnabled: true }, orderBy: { weekday: "asc" } },
    },
  });
  if (!profile || !profile.user.isActive) notFound();

  const initials = profile.user.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border bg-cream">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <KaamoraLogo size={34} />
          <p className="hidden items-center gap-1.5 text-xs font-medium text-muted-foreground sm:flex">
            <QrCode className="h-4 w-4" /> Digital Passport · scanned view
          </p>
        </div>
      </header>

      <main className="flex-1">
        <section className="bg-olive-deep py-10 text-cream">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-6 px-4 sm:px-6">
            <Avatar className="h-20 w-20 border-2 border-lime-brand">
              <AvatarImage src={profile.user.avatarUrl ?? undefined} alt={profile.user.name} />
              <AvatarFallback className="bg-olive-forest text-xl">{initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight">{profile.user.name}</h1>
                <VerificationBadge status={profile.verificationStatus} className="bg-cream" />
              </div>
              <p className="mt-1 text-sm text-cream/75">{profile.headline}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-cream/60">
                <span className="font-mono text-lime-soft">ID: {profile.passportCode.toUpperCase()}</span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-lime-brand" /> {profile.locality?.name ?? "Jorhat"} · {profile.serviceRadiusKm} km
                </span>
                <span>{profile.experienceYears} yrs experience</span>
                <span>{profile.completedJobsCount} jobs on KAAMORA</span>
                <RatingStars rating={profile.avgRating} count={profile.ratingCount} />
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Verified skills</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {profile.skills.map((s) => (
                <span key={s.id} className="rounded-full bg-lime-tint px-3 py-1.5 text-sm font-medium text-olive-forest">
                  {s.category.name} · {s.experienceYears}y
                </span>
              ))}
              {profile.skills.length === 0 && <p className="text-sm text-muted-foreground">No skills listed yet.</p>}
            </div>
          </section>

          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Working hours</h2>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
              {profile.availability.map((a) => (
                <li key={a.id} className="rounded-lg border border-border bg-card p-3 text-center">
                  <p className="font-medium">{WEEKDAYS[a.weekday]}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {String(Math.floor(a.startMinute / 60)).padStart(2, "0")}:{String(a.startMinute % 60).padStart(2, "0")}–
                    {String(Math.floor(a.endMinute / 60)).padStart(2, "0")}:{String(a.endMinute % 60).padStart(2, "0")}
                  </p>
                </li>
              ))}
              {profile.availability.length === 0 && <li className="text-sm text-muted-foreground">Not published.</li>}
            </ul>
          </section>

          <section>
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Reviews from KAAMORA customers</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {profile.reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-border bg-card p-4">
                  <RatingStars rating={r.rating} />
                  <p className="mt-2 text-sm leading-relaxed">{r.comment || "—"}</p>
                  <p className="mt-2 text-xs text-muted-foreground">— {r.customer.name}</p>
                </div>
              ))}
              {profile.reviews.length === 0 && <p className="text-sm text-muted-foreground">No reviews yet.</p>}
            </div>
          </section>

          <p className="flex items-start gap-2 rounded-xl border border-olive-line bg-olive-hover/40 p-4 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-olive-forest" />
            This public profile is generated by KAAMORA&apos;s Digital Passport system. Verification status
            reflects a completed document review by the KAAMORA operations team. Contact details are never
            published — book through the platform for a documented, protected transaction.
          </p>

          <Link
            href="/services"
            className="inline-flex items-center gap-2 rounded-md bg-olive-deep px-5 py-2.5 text-sm font-semibold text-lime-soft transition-colors hover:bg-olive-forest"
          >
            <IdCard className="h-4 w-4" /> Book a service on KAAMORA
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
