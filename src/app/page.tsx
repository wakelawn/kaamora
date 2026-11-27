import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { MarketingNav, type NavUser } from "@/components/marketing/nav";
import { Hero } from "@/components/marketing/hero";
import { ServicesGrid, type GridCategory } from "@/components/marketing/services-grid";
import { AiAssistantWidget } from "@/components/marketing/ai-assistant-widget";
import { CommunitySection, type CommunityCard } from "@/components/marketing/community-section";
import { HowItWorksSection } from "@/components/marketing/how-it-works";
import { FindWork, TrustSafety } from "@/components/marketing/find-work";
import { CityDemandMap, type MapPoint } from "@/components/marketing/city-map-lazy";
import { FaqSection } from "@/components/marketing/faq";
import { ScrollReveal } from "@/components/marketing/scroll-reveal";
import { SiteFooter } from "@/components/layout/site-footer";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const session = await getSession();
  const navUser: NavUser =
    session && (session.role === "CUSTOMER" || session.role === "PROFESSIONAL" || session.role === "ADMIN")
      ? { name: session.name, role: session.role }
      : null;

  const [cities, categories, communityRequests, city] = await Promise.all([
    db.city.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    db.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { services: { where: { isActive: true } } } } },
    }),
    db.communityRequest.findMany({
      where: { status: { in: ["OPEN", "GROUPED", "PROFESSIONAL_ASSIGNED", "QUOTATION_SUBMITTED"] } },
      orderBy: { createdAt: "desc" },
      take: 3,
      include: { category: true, locality: true, city: true },
    }),
    db.city.findFirst({ where: { isActive: true }, include: { localities: true } }),
  ]);

  const gridCategories: GridCategory[] = categories.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    icon: c.icon,
    basePriceFrom: c.basePriceFrom,
    serviceCount: c._count.services,
  }));

  const communityCards: CommunityCard[] = communityRequests.map((r) => ({
    id: r.id,
    code: r.code,
    title: r.title,
    categoryName: r.category.name,
    localityName: r.locality.name,
    cityName: r.city.name,
    participants: r.currentParticipants,
    target: r.targetParticipants,
    deadline: r.deadline.toISOString(),
    status: r.status,
  }));

  // Anonymized city demand (seeded demo data): bookings + professionals per locality
  const mapPoints: MapPoint[] = city
    ? await Promise.all(
        city.localities.map(async (loc) => {
          const [demand, professionals] = await Promise.all([
            db.booking.count({ where: { cityId: city.id, localityId: loc.id } }),
            db.professionalProfile.count({ where: { cityId: city.id, localityId: loc.id } }),
          ]);
          return {
            locality: loc.name,
            lat: loc.lat,
            lng: loc.lng,
            demand: demand + 4, // floor so sparse demo localities still visualise
            professionals,
            underserved: loc.isUnderserved,
          };
        })
      )
    : [];

  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNav user={navUser} />

      <main className="flex-1">
        <Hero cities={cities.map((c) => ({ id: c.id, name: c.name, state: c.state }))} />

        {/* 03 · Services */}
        <section id="services" aria-labelledby="services-heading" className="bg-olive-deep py-16 text-cream sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <ScrollReveal>
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime-soft">Services</p>
                <h2 id="services-heading" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                  Everyday expertise, one neighbourhood away.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-cream/70">
                  Twelve categories covering the repairs and maintenance that smaller-city homes and shops
                  actually need — with indicative starting prices and professionals who work where you live.
                </p>
              </div>
            </ScrollReveal>
            <div className="mt-10">
              <ServicesGrid categories={gridCategories} />
            </div>
          </div>
        </section>

        {/* 04 · AI Fix Assistant */}
        <section id="ai-assistant" aria-labelledby="ai-heading" className="bg-olive-deep py-16 text-cream sm:py-20">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:items-center">
            <ScrollReveal>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime-brand">AI Fix Assistant</p>
              <h2 id="ai-heading" className="mt-3 text-3xl font-bold tracking-tight text-cream sm:text-4xl">
                Not sure what needs fixing?
              </h2>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-cream/70">
                Describe the problem in your own words, upload a photo, or speak in your language. The
                assistant suggests the likely service category, how urgent it is, an indicative price
                range — and the right professional for the job.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-cream/75">
                {[
                  "Text, photo and voice input with regional-language support",
                  "Structured triage: category · urgency · price indication · professional type",
                  "Rule-based fallback keeps the assistant working even without AI services",
                  "Hazards like fires, gas leaks and live wires are routed to emergency services — never repair instructions",
                ].map((li) => (
                  <li key={li} className="flex gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lime-brand" />
                    {li}
                  </li>
                ))}
              </ul>
              <p className="mt-6 max-w-lg text-xs leading-relaxed text-cream/50">
                Assessments are preliminary guidance, not diagnoses. A professional confirms the actual
                issue on site before any work or charge.
              </p>
            </ScrollReveal>
            <ScrollReveal>
              <AiAssistantWidget />
            </ScrollReveal>
          </div>
        </section>

        {/* 05 · Community Fix */}
        <section id="community-fix" aria-labelledby="community-heading" className="bg-olive-deep py-16 text-cream sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <ScrollReveal>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime-soft">Community Fix</p>
                  <h2 id="community-heading" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                    Better Together. More Affordable.
                  </h2>
                  <p className="mt-4 text-base leading-relaxed text-cream/70">
                    Neighbours in the same locality combine similar needs into one coordinated booking —
                    one visit, one group quotation, individual approval for every household. Savings
                    appear only when a professional actually quotes for the group.
                  </p>
                </div>
              </div>
            </ScrollReveal>
            <div className="mt-10">
              <CommunitySection requests={communityCards} />
            </div>
          </div>
        </section>

        {/* 06 · How KAAMORA works */}
        <section id="how-it-works" aria-labelledby="how-heading" className="border-y border-border bg-card py-16 text-olive-deep sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <ScrollReveal>
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-olive-forest">How it works</p>
                <h2 id="how-heading" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                  From problem to solved, in four steps.
                </h2>
              </div>
            </ScrollReveal>
            <div className="mt-12">
              <HowItWorksSection />
            </div>
          </div>
        </section>

        {/* 07 · Find Work */}
        <section id="find-work" aria-labelledby="find-work-heading" className="bg-olive-deep py-16 text-cream sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 id="find-work-heading" className="sr-only">Find work with KAAMORA</h2>
            <FindWork />
          </div>
        </section>

        {/* 08 · Trust & safety */}
        <section id="trust" aria-labelledby="trust-heading" className="bg-olive-deep py-16 text-cream sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <ScrollReveal>
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime-brand">Trust &amp; safety</p>
                <h2 id="trust-heading" className="mt-3 text-3xl font-bold tracking-tight text-cream sm:text-4xl">
                  Every claim we make leaves an audit trail.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-cream/70">
                  Trust in smaller cities is earned, not advertised. KAAMORA ties verification,
                  pricing, completion and disputes to recorded system events — so what you see on a
                  profile is backed by data, not promises.
                </p>
              </div>
            </ScrollReveal>
            <div className="mt-10">
              <TrustSafety />
            </div>
          </div>
        </section>

        {/* 09 · City impact */}
        <section id="city-impact" aria-labelledby="city-heading" className="bg-olive-deep py-16 text-cream sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <ScrollReveal>
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-lime-soft">City impact</p>
                <h2 id="city-heading" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                  Where the work is — and where it isn&apos;t yet.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-cream/70">
                  Demand and professional coverage across Jorhat, anonymized and seeded with
                  demonstration data. Underserved localities (dashed rings) guide where KAAMORA
                  recruits next.
                </p>
              </div>
            </ScrollReveal>
            <div className="mt-10">
              {city && mapPoints.length > 0 ? (
                <CityDemandMap center={{ lat: city.centerLat, lng: city.centerLng }} points={mapPoints} />
              ) : (
                <p className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                  City map activates once the first city is seeded.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 10 · FAQ */}
        <section id="faq" aria-labelledby="faq-heading" className="border-t border-border bg-card py-16 text-olive-deep sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <ScrollReveal>
              <div className="mx-auto max-w-2xl text-center">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-olive-forest">FAQ</p>
                <h2 id="faq-heading" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                  Questions people actually ask.
                </h2>
              </div>
            </ScrollReveal>
            <div className="mt-10">
              <FaqSection />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
