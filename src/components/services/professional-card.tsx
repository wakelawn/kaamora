import Link from "next/link";
import { BadgeCheck, MapPin, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { RatingStars } from "./rating-stars";
import { VerificationBadge } from "./status-badge";

export type ProfessionalCardData = {
  id: string;
  name: string;
  headline: string;
  avatarUrl: string | null;
  verificationStatus: string;
  avgRating: number;
  ratingCount: number;
  completedJobsCount: number;
  experienceYears: number;
  locality: string | null;
  city: string | null;
  isOnline: boolean;
  categories: Array<{ name: string; slug: string }>;
  distanceKm?: number | null;
};

export function ProfessionalCard({ pro, bookHref = "/services" }: { pro: ProfessionalCardData; bookHref?: string }) {
  const initials = pro.name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <Card className="h-full border-border transition-colors hover:border-olive-forest">
      <CardContent className="flex h-full flex-col p-5">
        <div className="flex items-start gap-3">
          <Avatar className="h-12 w-12 border">
            <AvatarImage src={pro.avatarUrl ?? undefined} alt={pro.name} />
            <AvatarFallback className="bg-olive-deep text-lime-soft">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Link href={`/professionals/${pro.id}`} className="truncate font-semibold hover:underline">
                {pro.name}
              </Link>
              {pro.verificationStatus === "VERIFIED" && (
                <BadgeCheck className="h-4 w-4 shrink-0 text-olive-forest" aria-label="Verified professional" />
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground">{pro.headline}</p>
            <div className="mt-1.5">
              <RatingStars rating={pro.avgRating} count={pro.ratingCount} />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {pro.categories.slice(0, 3).map((c) => (
            <Link
              key={c.slug}
              href={`/services?category=${c.slug}`}
              className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-foreground/70 hover:bg-lime-tint"
            >
              {c.name}
            </Link>
          ))}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
          <p className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" />
            {pro.distanceKm != null ? `${pro.distanceKm} km away` : `${pro.locality ?? pro.city ?? "Local"}`}
          </p>
          <p className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" /> {pro.experienceYears} yrs exp
          </p>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-border pt-3.5">
          <VerificationBadge status={pro.verificationStatus} />
          <div className="flex items-center gap-2">
            {pro.isOnline && (
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-olive-forest">
                <span className="h-1.5 w-1.5 rounded-full bg-lime-brand" /> Online
              </span>
            )}
            <Link
              href={bookHref}
              className="rounded-md bg-olive-deep px-3 py-1.5 text-xs font-semibold text-lime-soft transition-colors hover:bg-olive-forest"
            >
              View &amp; book
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
