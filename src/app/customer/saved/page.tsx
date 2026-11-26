import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Heart, MapPin, Star } from "lucide-react";
import Link from "next/link";
import { RatingStars } from "@/components/services/rating-stars";
import { VerificationBadge } from "@/components/services/status-badge";
import { UnsaveButton } from "@/features/professionals/unsave-button";

export default async function CustomerSavedPage() {
  const dash = await getDashboardUser("CUSTOMER");
  if (!dash) redirect("/login");

  const saved = await db.savedProfessional.findMany({
    where: { userId: dash.user.id },
    include: {
      professional: {
        include: {
          user: { select: { name: true, avatarUrl: true } },
          locality: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Saved Professionals</h2>
        <p className="mt-1 text-sm text-muted-foreground">Professionals you&apos;ve saved for quick rebooking.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {saved.map((s) => (
          <Card key={s.id} className="transition-colors hover:border-lime-brand">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <Link href={`/professionals/${s.professional.id}`} className="font-semibold hover:underline">
                  {s.professional.user.name}
                </Link>
                <UnsaveButton professionalId={s.professional.id} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{s.professional.headline}</p>
              <div className="mt-2">
                <RatingStars rating={s.professional.avgRating} count={s.professional.ratingCount} />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <VerificationBadge status={s.professional.verificationStatus} />
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3" /> {s.professional.locality?.name ?? "Jorhat"}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
        {saved.length === 0 && (
          <Card className="sm:col-span-2 lg:col-span-3">
            <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
              <Heart className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                Nothing saved yet — browse professionals and tap “Save” on a profile.
              </p>
              <Link href="/services" className="text-sm font-semibold text-olive-forest underline">
                Browse services
              </Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
