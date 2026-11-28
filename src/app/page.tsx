import Link from "next/link";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { MarketingNav, type NavUser } from "@/components/marketing/nav";
import { Hero } from "@/components/marketing/hero";
import { type GridCategory } from "@/components/marketing/services-grid";
import { TradeCarousel } from "@/components/marketing/trade-carousel";
import { ServicesDirectory } from "@/components/marketing/services-directory";
import { AiAssistantWidget } from "@/components/marketing/ai-assistant-widget";
import { CommunitySection, type CommunityCard } from "@/components/marketing/community-section";
import { HowItWorksSection } from "@/components/marketing/how-it-works";
import { FindWork, TrustSafety } from "@/components/marketing/find-work";
import { CityImpactSection, type CityMapDataset } from "@/components/marketing/city-impact-section";
import { type MapPoint } from "@/components/marketing/city-map-lazy";
import { FaqSection } from "@/components/marketing/faq";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Users2, Coins, Sprout, ArrowRight } from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import GradientASCII from "@/components/marketing/GradientASCII";

export const dynamic = "force-dynamic";

export default async function LandingPage({
  searchParams,
}: {
  searchParams?: Promise<{ city?: string }>;
}) {
  const sp = (await searchParams) ?? {};
  const session = await getSession();
  const navUser: NavUser =
    session && (session.role === "CUSTOMER" || session.role === "PROFESSIONAL" || session.role === "ADMIN")
      ? { name: session.name, role: session.role }
      : null;

  const [cities, categories, communityRequests, bookingCounts, profCounts] = await Promise.all([
    db.city.findMany({ where: { isActive: true }, orderBy: { name: "asc" }, include: { localities: true } }),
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
    db.booking.groupBy({
      by: ["localityId"],
      where: { localityId: { not: null } },
      _count: { _all: true },
    }),
    db.professionalProfile.groupBy({
      by: ["localityId"],
      where: { localityId: { not: null }, verificationStatus: "VERIFIED" },
      _count: { _all: true },
    }),
  ]);

  const demandByLoc = new Map(bookingCounts.map((b) => [b.localityId!, b._count._all]));
  const prosByLoc = new Map(profCounts.map((p) => [p.localityId!, p._count._all]));

  const cityDatasets: CityMapDataset[] = cities.map((c) => {
    const points: MapPoint[] = c.localities.map((loc) => {
      const pros = prosByLoc.get(loc.id) ?? 0;
      const bookings = demandByLoc.get(loc.id) ?? 0;
      return {
        locality: loc.name,
        lat: loc.lat,
        lng: loc.lng,
        demand: bookings + pros * 2 + 3,
        professionals: pros,
        underserved: loc.isUnderserved,
      };
    });
    const verifiedProsCount = c.localities.reduce((sum, l) => sum + (prosByLoc.get(l.id) ?? 0), 0);
    return {
      city: { id: c.id, name: c.name, state: c.state, centerLat: c.centerLat, centerLng: c.centerLng },
      points,
      verifiedProsCount,
    };
  });

  const initialCityId =
    (sp.city && cities.some((c) => c.id === sp.city) ? sp.city : undefined) ??
    cities.find((c) => c.name === "Jorhat")?.id ??
    cities[0]?.id;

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

  return (
    <div className="relative flex min-h-screen flex-col bg-[#031314]">
      {/* Full-landing-page interactive WebGL2 ASCII backdrop (dpr capped at 1.25 for smooth 60fps on HiDPI) */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
        <GradientASCII
          colors={["#031314", "#051F20", "#0B2B26", "#163832", "#235347", "#8EB69B", "#DAF1DE"]}
          shape="horizon"
          characters=" =+xX0S8#@"
          cellSize={18}
          density={0.78}
          glyphOpacity={0.85}
          gradientOpacity={0.72}
          glow={0.22}
          flicker={0.2}
          speed={0.85}
          grain={0.06}
          dpr={1.25}
          lightMode={false}
          mouseInteraction={true}
          clickEffect="wave"
        />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <MarketingNav user={navUser} />

        <main className="flex-1">
          <Hero
            cities={cities.map((c) => ({
              id: c.id,
              name: c.name,
              state: c.state,
              centerLat: c.centerLat,
              centerLng: c.centerLng,
            }))}
            initialCityId={initialCityId}
          />

          {/* Interactive Drag-to-Explore Showcase (Kind-50 style) */}
          <section id="services" aria-label="Featured local trades" className="bg-transparent pb-10 pt-0 text-cream sm:pb-12">
            <TradeCarousel categories={gridCategories} />
          </section>

          {/* Brand Values Strip */}
          <section aria-label="KAAMORA brand values" className="border-y border-[#8EB69B]/18 bg-[#0B2B26]/48 py-5 text-cream backdrop-blur-xl shadow-[inset_0_1px_0_rgba(218,241,222,0.08)]">
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 sm:px-6 lg:grid-cols-4">
              {[
                { Icon: ShieldCheck, title: "Trust", desc: "ID & skill-verified local pros" },
                { Icon: Users2, title: "Accessibility", desc: "Built for Tier 2 & 3 neighbourhoods" },
                { Icon: Coins, title: "Affordability", desc: "Upfront quotes & group bookings" },
                { Icon: Sprout, title: "Empowerment", desc: "Portable Digital Passport for workers" },
              ].map((v) => (
                <div key={v.title} className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#8EB69B]/20 bg-[#031314]/70 text-lime-brand">
                    <v.Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold leading-tight text-cream">{v.title}</p>
                    <p className="truncate text-xs text-muted-foreground">{v.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Complete Numbered Directory (Kind-50 style) */}
          <section id="directory" aria-labelledby="services-heading" className="bg-[#031314]/52 py-10 text-cream backdrop-blur-sm sm:py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="max-w-[58ch]">
                  <h2 id="services-heading" className="text-3xl font-bold tracking-[-0.02em] text-cream sm:text-4xl">
                    The Complete Local Directory.
                  </h2>
                  <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                    Twelve essential trades with indicative labour starting points and verified professionals
                    in your area.
                  </p>
                </div>
                <Link href="/services" className="inline-flex items-center gap-1.5 text-sm font-semibold text-lime-soft hover:underline">
                  Browse all professionals <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-7">
                <ServicesDirectory categories={gridCategories} />
              </div>
            </div>
          </section>

          {/* 04 · AI Fix Assistant */}
          <section id="ai-assistant" aria-labelledby="ai-heading" className="border-t border-[#8EB69B]/18 bg-[#0B2B26]/45 py-10 text-cream backdrop-blur-xl shadow-[inset_0_1px_0_rgba(218,241,222,0.06)] sm:py-12">
            <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:items-center">
              <div>
                <h2 id="ai-heading" className="text-3xl font-bold tracking-[-0.02em] text-cream sm:text-4xl">
                  Not sure what needs fixing?
                </h2>
                <p className="mt-3 max-w-[54ch] text-base leading-relaxed text-muted-foreground">
                  Describe the problem in your own words, upload a photo, or speak in your language. The
                  assistant suggests the likely service category, how urgent it is, an indicative price
                  range — and the right professional for the job.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-cream/85">
                  {[
                    "Text, photo and voice input with regional-language support",
                    "Structured triage: category, urgency, price indication and professional type",
                    "Rule-based fallback keeps the assistant working even without AI services",
                    "Hazards like fires, gas leaks and live wires are routed to emergency services — never repair instructions",
                  ].map((li) => (
                    <li key={li} className="flex gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lime-brand" />
                      {li}
                    </li>
                  ))}
                </ul>
                <p className="mt-5 max-w-[54ch] text-xs leading-relaxed text-muted-foreground">
                  Assessments are preliminary guidance, not diagnoses. A professional confirms the actual
                  issue on site before any work or charge.
                </p>
              </div>
              <div>
                <AiAssistantWidget />
              </div>
            </div>
          </section>

          {/* 05 · Community Fix */}
          <section id="community-fix" aria-labelledby="community-heading" className="border-t border-[#8EB69B]/15 bg-[#031314]/52 py-10 text-cream backdrop-blur-sm sm:py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="max-w-[60ch]">
                <h2 id="community-heading" className="text-3xl font-bold tracking-[-0.02em] text-cream sm:text-4xl">
                  Better together, more affordable.
                </h2>
                <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                  Neighbours in the same locality combine similar needs into one coordinated booking —
                  one visit, one group quotation, individual approval for every household. Savings
                  appear only when a professional actually quotes for the group.
                </p>
              </div>
              <div className="mt-7">
                <CommunitySection requests={communityCards} />
              </div>
            </div>
          </section>

          {/* 06 · How KAAMORA works */}
          <section id="how-it-works" aria-labelledby="how-heading" className="border-y border-[#8EB69B]/18 bg-[#0B2B26]/45 py-10 text-cream backdrop-blur-xl shadow-[inset_0_1px_0_rgba(218,241,222,0.06)] sm:py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="mx-auto max-w-2xl text-center">
                <h2 id="how-heading" className="text-3xl font-bold tracking-[-0.02em] text-cream sm:text-4xl">
                  From problem to solved, in four steps.
                </h2>
              </div>
              <div className="mt-8">
                <HowItWorksSection />
              </div>
            </div>
          </section>

          {/* 07 · Find Work */}
          <section id="find-work" aria-labelledby="find-work-heading" className="bg-[#031314]/52 py-10 text-cream backdrop-blur-sm sm:py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <h2 id="find-work-heading" className="sr-only">Find work with KAAMORA</h2>
              <FindWork />
            </div>
          </section>

          {/* 08 · Trust & safety */}
          <section id="trust" aria-labelledby="trust-heading" className="border-t border-[#8EB69B]/18 bg-[#0B2B26]/45 py-10 text-cream backdrop-blur-xl shadow-[inset_0_1px_0_rgba(218,241,222,0.06)] sm:py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="max-w-[60ch]">
                <h2 id="trust-heading" className="text-3xl font-bold tracking-[-0.02em] text-cream sm:text-4xl">
                  Every claim we make leaves an audit trail.
                </h2>
                <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                  Trust in smaller cities is earned, not advertised. KAAMORA ties verification,
                  pricing, completion and disputes to recorded system events — so what you see on a
                  profile is backed by data, not promises.
                </p>
              </div>
              <div className="mt-7">
                <TrustSafety />
              </div>
            </div>
          </section>

          {/* 09 · City impact */}
          <section id="city-impact" aria-labelledby="city-heading" className="border-t border-[#8EB69B]/15 bg-[#031314]/52 py-10 text-cream backdrop-blur-sm sm:py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="max-w-[60ch]">
                <h2 id="city-heading" className="text-3xl font-bold tracking-[-0.02em] text-cream sm:text-4xl">
                  Where the work is — and where it isn&apos;t yet.
                </h2>
                <p className="mt-2 text-base leading-relaxed text-muted-foreground">
                  Demand and professional coverage across the city, anonymized from
                  booking activity. Underserved localities (dashed rings) guide where KAAMORA
                  recruits next.
                </p>
              </div>
              <div className="mt-7">
                <CityImpactSection datasets={cityDatasets} initialCityId={initialCityId} />
              </div>
            </div>
          </section>

          {/* 10 · FAQ */}
          <section id="faq" aria-labelledby="faq-heading" className="border-t border-[#8EB69B]/18 bg-[#0B2B26]/45 py-10 text-cream backdrop-blur-xl shadow-[inset_0_1px_0_rgba(218,241,222,0.06)] sm:py-12">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="mx-auto max-w-2xl text-center">
                <h2 id="faq-heading" className="text-3xl font-bold tracking-[-0.02em] text-cream sm:text-4xl">
                  Questions people actually ask.
                </h2>
              </div>
              <div className="mt-7">
                <FaqSection />
              </div>
            </div>
          </section>

          {/* Closing Editorial CTA */}
          <section className="border-t border-[#8EB69B]/15 bg-[#031314]/45 py-12 text-center text-cream backdrop-blur-sm">
            <div className="mx-auto max-w-3xl px-4 sm:px-6">
              <h2 className="text-3xl font-extrabold tracking-[-0.025em] text-cream sm:text-5xl">
                Be part of the network that keeps your city running.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
                Whether you need a trusted repair at home or steady local work as a skilled technician,
                KAAMORA is built for you.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link href="/services">
                  <Button size="lg" className="font-semibold">
                    Book a Service <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="lg" variant="outline" className="border-lime-brand/40 bg-card/80 text-lime-soft hover:bg-olive-hover">
                    Join as a Professional
                  </Button>
                </Link>
              </div>
            </div>
          </section>
        </main>

        <SiteFooter />
      </div>
    </div>
  );
}
