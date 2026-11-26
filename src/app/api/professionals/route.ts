import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { ok, handleRouteError } from "@/lib/api";
import { professionalsQuerySchema } from "@/schemas/booking";
import { haversineKm } from "@/lib/geo";

/**
 * Public professional search. PostGIS powers the production deployment
 * (supabase/migrations); here distance is computed with haversine over the
 * verified professional pool.
 */
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = professionalsQuerySchema.parse(Object.fromEntries(sp.entries()));

    const where = {
      verificationStatus: q.verifiedOnly === "false" ? undefined : ("VERIFIED" as const),
      isOnline: q.onlineOnly === "true" ? true : undefined,
      avgRating: q.minRating ? { gte: q.minRating } : undefined,
      user: { isActive: true, suspendedAt: null },
      ...(q.categorySlug && {
        skills: { some: { category: { is: { slug: q.categorySlug } } } },
      }),
    };

    const profiles = await db.professionalProfile.findMany({
      where,
      include: {
        user: { select: { name: true, avatarUrl: true, city: { select: { name: true } } } },
        locality: { select: { name: true } },
        skills: { include: { category: { select: { name: true, slug: true } } } },
      },
      take: 200,
    });

    let results = profiles;

    // Filter by professional type (from AI assistant "See available professionals")
    if (q.professionalType) {
      const needle = q.professionalType.toLowerCase();
      results = results.filter((p) =>
        p.headline.toLowerCase().includes(needle) ||
        p.skills.some((s) => s.category.name.toLowerCase().includes(needle)) ||
        needle.includes(p.skills[0]?.category.name.toLowerCase() ?? "")
      );
    }

    // Text search on headline/bio
    if (q.q) {
      const needle = q.q.toLowerCase();
      results = results.filter(
        (p) =>
          p.headline.toLowerCase().includes(needle) ||
          p.bio.toLowerCase().includes(needle) ||
          p.user.name.toLowerCase().includes(needle) ||
          p.skills.some((s) => s.category.name.toLowerCase().includes(needle))
      );
    }

    // Geospatial: sort by distance from the searcher and apply service radius
    let distanceById: Record<string, number> = {};
    if (q.lat !== undefined && q.lng !== undefined) {
      results = results.filter((p) => {
        if (p.lat == null || p.lng == null) return true;
        const d = haversineKm(q.lat!, q.lng!, p.lat, p.lng);
        distanceById[p.id] = Math.round(d * 10) / 10;
        return d <= Math.max(p.serviceRadiusKm, q.radiusKm ?? 0);
      });
      results.sort(
        (a, b) =>
          (distanceById[a.id] ?? 1e9) - (distanceById[b.id] ?? 1e9) ||
          b.avgRating - a.avgRating
      );
    } else {
      results.sort((a, b) => b.avgRating - a.avgRating || b.completedJobsCount - a.completedJobsCount);
    }

    const limit = q.limit ?? 24;
    return ok({
      professionals: results.slice(0, limit).map((p) => ({
        id: p.id,
        name: p.user.name,
        headline: p.headline,
        bio: p.bio,
        avatarUrl: p.user.avatarUrl,
        verificationStatus: p.verificationStatus,
        avgRating: p.avgRating,
        ratingCount: p.ratingCount,
        completedJobsCount: p.completedJobsCount,
        experienceYears: p.experienceYears,
        locality: p.locality?.name ?? null,
        city: p.user.city?.name ?? null,
        isOnline: p.isOnline,
        passportCode: p.passportCode,
        categories: p.skills.map((s) => ({ name: s.category.name, slug: s.category.slug })),
        distanceKm: distanceById[p.id] ?? null,
      })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
