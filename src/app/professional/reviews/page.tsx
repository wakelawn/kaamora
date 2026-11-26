import { db } from "@/lib/db";
import { getDashboardUser } from "@/features/dashboards/user";
import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { RatingStars } from "@/components/services/rating-stars";
import { Star } from "lucide-react";

export default async function ProfessionalReviewsPage() {
  const dash = await getDashboardUser("PROFESSIONAL");
  if (!dash) redirect("/login");
  const profile = dash.user.professionalProfile!;

  const reviews = await db.review.findMany({
    where: { professionalId: profile.id },
    orderBy: { createdAt: "desc" },
    include: { customer: { select: { name: true } }, booking: { select: { code: true, service: { select: { name: true } } } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Reviews</h2>
          <p className="mt-1 text-sm text-muted-foreground">What customers say about your work.</p>
        </div>
        <RatingStars rating={profile.avgRating} count={profile.ratingCount} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reviews.map((r) => (
          <Card key={r.id}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <RatingStars rating={r.rating} />
                <span className="text-xs text-muted-foreground">
                  {new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed">{r.comment || "No written feedback."}</p>
              <p className="mt-3 text-xs text-muted-foreground">
                — {r.customer.name} · {r.booking.service.name} ({r.booking.code})
              </p>
            </CardContent>
          </Card>
        ))}
        {reviews.length === 0 && (
          <Card className="md:col-span-2">
            <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
              <Star className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">No reviews yet — they appear after customers rate completed jobs.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
