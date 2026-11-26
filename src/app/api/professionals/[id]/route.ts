import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, fail, handleRouteError } from "@/lib/api";

type Params = { params: Promise<{ id: string }> };

/** Public professional profile — no home location, no private contact info. */
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    const profile = await db.professionalProfile.findUnique({
      where: { id },
      include: {
        user: { select: { name: true, avatarUrl: true, city: { select: { name: true } } } },
        locality: { select: { name: true } },
        skills: { include: { category: { select: { name: true, slug: true } } } },
        portfolio: true,
        availability: { where: { isEnabled: true } },
        reviews: {
          take: 10,
          orderBy: { createdAt: "desc" },
          include: { customer: { select: { name: true } }, booking: { select: { code: true } } },
        },
      },
    });
    if (!profile || !profile.user) return fail("Professional not found.", 404);

    return ok({
      professional: {
        id: profile.id,
        name: profile.user.name,
        headline: profile.headline,
        bio: profile.bio,
        avatarUrl: profile.user.avatarUrl,
        city: profile.user.city?.name ?? null,
        locality: profile.locality?.name ?? null,
        verificationStatus: profile.verificationStatus,
        verifiedAt: profile.verifiedAt,
        avgRating: profile.avgRating,
        ratingCount: profile.ratingCount,
        completedJobsCount: profile.completedJobsCount,
        experienceYears: profile.experienceYears,
        isOnline: profile.isOnline,
        passportCode: profile.passportCode,
        categories: profile.skills.map((s) => s.category.name),
        portfolio: profile.portfolio.map((p) => ({ caption: p.caption, url: p.storagePath })),
        availability: profile.availability,
        reviews: profile.reviews.map((r) => ({
          rating: r.rating,
          comment: r.comment,
          createdAt: r.createdAt,
          customerName: r.customer.name,
          bookingCode: r.booking.code,
        })),
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
