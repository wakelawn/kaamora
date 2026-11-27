import { headers } from "next/headers";
import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { Card, CardContent } from "@/components/ui/card";
import { KaamoraMark } from "@/components/layout/logo";
import { VerificationBadge } from "@/components/services/status-badge";
import { RatingStars } from "@/components/services/rating-stars";
import { IdCard, QrCode, CheckCircle2 } from "lucide-react";

export default async function DigitalPassportPage() {
  const dash = await getDashboardUser("PROFESSIONAL");
  if (!dash) redirect("/login");
  const profile = dash.user.professionalProfile!;

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? "http";
  const publicUrl = `${proto}://${host}/p/${profile.passportCode}`;
  const qrDataUrl = await QRCode.toDataURL(publicUrl, {
    width: 240,
    margin: 1,
    color: { dark: "#151C08", light: "#F5F9DC" },
  });

  const skills = await db.professionalSkill.findMany({
    where: { professionalId: profile.id },
    include: { category: { select: { name: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <IdCard className="h-5 w-5 text-olive-forest" /> Digital Passport
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Your portable professional identity on KAAMORA. Share the QR code anywhere — it opens your public
          profile with skills, ratings and completed jobs. Identity documents and personal contact details
          are never shown publicly.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        {/* passport card */}
        <Card className="overflow-hidden bg-olive-deep text-cream">
          <CardContent className="p-0">
            <div className="flex items-center justify-between border-b border-olive-line bg-olive-hover/60 px-6 py-4">
              <span className="text-sm font-bold tracking-[0.14em] text-cream">
                KAAM<span className="text-lime-brand">ORA</span>
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-lime-brand">Digital Passport</span>
            </div>
            <div className="grid gap-5 px-6 py-6 sm:grid-cols-[1fr_auto]">
              <div className="space-y-3">
                <p className="text-xs uppercase tracking-wider text-cream/50">Worker ID</p>
                <p className="font-mono text-lg font-semibold text-lime-soft">{profile.passportCode.toUpperCase()}</p>
                <p className="text-xl font-bold">{dash.user.name}</p>
                <p className="text-sm text-cream/70">{profile.headline}</p>
                <div className="flex flex-wrap gap-1.5">
                  {skills.map((s) => (
                    <span key={s.id} className="rounded-full bg-olive-forest px-2.5 py-1 text-[11px] font-medium text-soft-lime">
                      {s.category.name}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <VerificationBadge status={profile.verificationStatus} className="bg-olive-deep" />
                  <RatingStars rating={profile.avgRating} count={profile.ratingCount} />
                </div>
                <p className="text-xs text-cream/50">
                  {profile.completedJobsCount} jobs completed · {profile.experienceYears} years experience
                </p>
              </div>
              <div className="flex flex-col items-center gap-2">
                <img src={qrDataUrl} alt="QR code linking to your public KAAMORA profile" width={168} height={168} className="rounded-lg bg-cream p-2" />
                <p className="max-w-[168px] break-all text-center text-[10px] text-cream/50">{publicUrl}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* sharing + rules */}
        <div className="space-y-5">
          <Card>
            <CardContent className="p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <QrCode className="h-4 w-4 text-olive-forest" /> Share outside KAAMORA
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Print the QR on your visiting card, van or shop front. Anyone who scans it sees your live
                KAAMORA reputation — no app needed.
              </p>
              <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-olive-forest" /> Public: skills, experience, ratings, portfolio, completed jobs</li>
                <li className="flex gap-2"><CheckCircle2 className="h-4 w-4 text-olive-forest" /> Never public: phone, exact home location, verification documents</li>
              </ul>
              <a
                href={publicUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-olive-deep px-4 py-2 text-sm font-semibold text-lime-soft transition-colors hover:bg-olive-forest"
              >
                <KaamoraMark size={20} variant="chip" /> Open my public profile
              </a>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
