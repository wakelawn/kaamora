import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { MarketingNav, type NavUser } from "@/components/marketing/nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { ServicesGrid } from "@/components/marketing/services-grid";
import { ProfessionalCard, type ProfessionalCardData } from "@/components/services/professional-card";
import { MarketplaceActions } from "@/components/booking/marketplace-actions";
import { haversineKm } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const categorySlug = sp.category;
  const query = sp.q?.trim();
  const minRating = sp.minRating ? Number(sp.minRating) : undefined;
  const onlineOnly = sp.onlineOnly === "true";

  const session = await getSession();
  const navUser: NavUser =
    session && (session.role === "CUSTOMER" || session.role === "PROFESSIONAL" || session.role === "ADMIN")
      ? { name: session.name, role: session.role }
      : null;

  const [categories, services, cities] = await Promise.all([
    db.serviceCategory.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    db.service.findMany({
      where: { isActive: true, ...(categorySlug ? { category: { slug: categorySlug } } : {}) },
      include: { category: { select: { id: true, name: true, slug: true } } },
      orderBy: { name: "asc" },
    }),
    db.city.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  const selectedCityId = sp.city && cities.some((c) => c.id === sp.city) ? sp.city : undefined;
  const city = selectedCityId ? cities.find((c) => c.id === selectedCityId) : cities[0];
  const profiles = await db.professionalProfile.findMany({
    where: {
      verificationStatus: "VERIFIED",
      user: { isActive: true, suspendedAt: null },
      ...(selectedCityId ? { cityId: selectedCityId } : {}),
      ...(categorySlug ? { skills: { some: { category: { slug: categorySlug } } } } : {}),
      ...(minRating ? { avgRating: { gte: minRating } } : {}),
      ...(onlineOnly ? { isOnline: true } : {}),
    },
    include: {
      user: { select: { name: true, avatarUrl: true, city: { select: { name: true } } } },
      locality: { select: { name: true } },
      skills: { include: { category: { select: { name: true, slug: true } } } },
    },
    take: 60,
  });

  let professionals: ProfessionalCardData[] = profiles.map((p) => ({
    id: p.id,
    name: p.user.name,
    headline: p.headline,
    avatarUrl: p.user.avatarUrl,
    verificationStatus: p.verificationStatus,
    avgRating: p.avgRating,
    ratingCount: p.ratingCount,
    completedJobsCount: p.completedJobsCount,
    experienceYears: p.experienceYears,
    locality: p.locality?.name ?? null,
    city: p.user.city?.name ?? null,
    isOnline: p.isOnline,
    categories: p.skills.map((s) => ({ name: s.category.name, slug: s.category.slug })),
    distanceKm:
      city && p.lat != null && p.lng != null
        ? Math.round(haversineKm(city.centerLat, city.centerLng, p.lat, p.lng) * 10) / 10
        : null,
  }));

  if (query) {
    const needle = query.toLowerCase();
    professionals = professionals.filter(
      (p) =>
        p.name.toLowerCase().includes(needle) ||
        p.headline.toLowerCase().includes(needle) ||
        p.categories.some((c) => c.name.toLowerCase().includes(needle))
    );
  }
  professionals.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999) || b.avgRating - a.avgRating);

  const activeCategory = categories.find((c) => c.slug === categorySlug);

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav user={navUser} />
      <main className="flex-1">
        {/* header band */}
        <section className="bg-olive-deep py-10 text-cream">
          <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-4 sm:px-6">
            <div>
              <h1 className="text-3xl font-bold tracking-[-0.02em] sm:text-4xl">
                {activeCategory
                  ? `${activeCategory.name} in ${selectedCityId && city ? city.name : "India"}`
                  : selectedCityId && city
                    ? `Trusted local services in ${city.name}`
                    : "Book trusted local services"}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-cream/75">
                {activeCategory?.description ??
                  "Indicative prices are labour starting points for a Tier-2 city. Every job moves through an approved quotation before work begins."}
              </p>
            </div>
            <MarketplaceActions
              services={services.map((s) => ({
                id: s.id,
                name: s.name,
                slug: s.slug,
                basePriceFrom: s.basePriceFrom,
                categoryName: s.category.name,
                categorySlug: s.category.slug,
                categoryId: s.category.id,
              }))}
              initialServiceSlug={sp.service}
            />
          </div>
        </section>

        {/* filters */}
        <section className="border-b border-border bg-[#0B2B26]/70 py-4 text-cream backdrop-blur-md" aria-label="Filters">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 sm:px-6">
            <a
              href="/services"
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${!categorySlug ? "border-lime-brand bg-[#163832] text-cream" : "border-border bg-[#031314]/80 text-cream/80 hover:border-lime-brand/50"}`}
            >
              All categories
            </a>
            {categories.map((c) => (
              <a
                key={c.slug}
                href={`/services?category=${c.slug}`}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${categorySlug === c.slug ? "border-lime-brand bg-[#163832] text-cream" : "border-border bg-[#031314]/80 text-cream/80 hover:border-lime-brand/50"}`}
              >
                {c.name}
              </a>
            ))}
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <a
                href={withParam(sp, "city", undefined)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium ${!selectedCityId ? "border-lime-brand bg-[#163832] text-cream" : "border-border bg-[#031314]/80 text-cream/80 hover:border-lime-brand/50"}`}
              >
                All cities
              </a>
              {cities.map((c) => (
                <a
                  key={c.id}
                  href={withParam(sp, "city", c.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium ${selectedCityId === c.id ? "border-lime-brand bg-[#163832] text-cream" : "border-border bg-[#031314]/80 text-cream/80 hover:border-lime-brand/50"}`}
                >
                  {c.name}
                </a>
              ))}
              <a
                href={withParam(sp, "minRating", sp.minRating === "4" ? undefined : "4")}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${sp.minRating === "4" ? "border-lime-brand bg-[#163832] text-cream" : "border-border bg-[#031314]/80 text-cream/80 hover:border-lime-brand/50"}`}
              >
                4★ &amp; above
              </a>
              <a
                href={withParam(sp, "onlineOnly", onlineOnly ? undefined : "true")}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${onlineOnly ? "border-lime-brand bg-[#163832] text-cream" : "border-border bg-[#031314]/80 text-cream/80 hover:border-lime-brand/50"}`}
              >
                Online now
              </a>
            </div>
          </div>
        </section>

        {/* professionals */}
        <section className="bg-[#031314] py-10 text-cream" aria-label="Available professionals">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">
                  Available professionals {professionals.length > 0 && `(${professionals.length})`}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Ranked by proximity and rating. Precise home locations are never shown.
                </p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {professionals.map((p) => (
                <ProfessionalCard key={p.id} pro={p} bookHref={`/professionals/${p.id}`} />
              ))}
            </div>
            {professionals.length === 0 && (
              <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
                <p className="font-semibold">No professionals match these filters yet</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  KAAMORA is actively recruiting in this category — try another category or clear filters.
                </p>
                <a href="/services" className="mt-4 inline-block text-sm font-semibold text-lime-brand underline">
                  Clear filters
                </a>
              </div>
            )}
          </div>
        </section>

        {/* services under category */}
        <section className="border-t border-border bg-[#0B2B26]/65 py-10 text-cream" aria-label="Service catalogue">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="text-xl font-semibold tracking-tight">Service catalogue &amp; indicative pricing</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s) => (
                <a
                  key={s.id}
                  href={`/services?category=${s.category.slug}&service=${s.slug}`}
                  className="flex items-center justify-between rounded-xl border border-[#8EB69B]/20 bg-[#031314]/70 p-4 transition-colors hover:border-lime-brand"
                >
                  <div>
                    <p className="text-sm font-semibold text-cream">{s.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{s.category.name}</p>
                  </div>
                  <p className="text-sm font-semibold tabular-nums text-lime-brand">from ₹{s.basePriceFrom}</p>
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function withParam(
  sp: Record<string, string | undefined>,
  key: string,
  value?: string
): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (v && k !== key) params.set(k, v);
  }
  if (value) params.set(key, value);
  const qs = params.toString();
  return `/services${qs ? `?${qs}` : ""}`;
}
