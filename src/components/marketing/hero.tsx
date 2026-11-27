"use client";

import { useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import { motion, useReducedMotion } from "framer-motion";
import { Search, MapPin, BadgeCheck, Sparkles, Wrench, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

export type HeroCity = { id: string; name: string; state: string };

export function Hero({ cities }: { cities: HeroCity[] }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !root.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from("[data-hero-label]", { y: 16, opacity: 0, duration: 0.5 })
        .from("[data-hero-word]", { y: 42, opacity: 0, duration: 0.7, stagger: 0.12 }, "-=0.25")
        .from("[data-hero-sub]", { y: 20, opacity: 0, duration: 0.55 }, "-=0.35")
        .from("[data-hero-cta]", { y: 18, opacity: 0, duration: 0.5, stagger: 0.08 }, "-=0.3")
        .from("[data-hero-image]", { x: 48, opacity: 0, duration: 0.8 }, "-=0.75")
        .from("[data-hero-float]", { scale: 0.85, opacity: 0, duration: 0.5, stagger: 0.15 }, "-=0.4");
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section ref={root} className="relative overflow-hidden bg-olive-deep text-cream">
      {/* brand backdrop — Forest Olive glow behind the portrait */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-gradient-to-l from-olive-forest/50 via-olive-forest/20 to-transparent lg:block" />
      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-16 pt-10 sm:px-6 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-2 lg:items-center lg:gap-8 lg:pb-20">
        {/* Left */}
        <div className="relative z-10">
          <p data-hero-label className="inline-flex items-center gap-2 rounded-full bg-lime-tint px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-olive-forest">
            <span className="h-1.5 w-1.5 rounded-full bg-lime-brand" />
            Your trusted local service network
          </p>
          <h1 className="mt-5 text-4xl font-bold leading-[1.06] tracking-tight sm:text-5xl xl:text-6xl">
            <span data-hero-word className="block text-cream">Better Services.</span>
            <span data-hero-word className="mt-1 block text-lime-soft">Closer to Home.</span>
          </h1>
          <p data-hero-sub className="mt-5 max-w-lg text-base leading-relaxed text-cream/70 sm:text-lg">
            Find trusted local professionals for everyday repairs, maintenance and essential
            services — wherever you call home.
          </p>

          <div className="mt-7 space-y-3">
            <div className="flex max-w-xl flex-col gap-2 sm:flex-row">
              <Select defaultValue={cities[0]?.id ?? ""}>
                <SelectTrigger className="w-full bg-white/60 backdrop-blur-md sm:w-44" aria-label="Select city">
                  <MapPin className="mr-1 h-4 w-4 text-olive-forest" />
                  <SelectValue placeholder="City" />
                </SelectTrigger>
                <SelectContent>
                  {cities.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}, {c.state}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <form action="/services" method="get" className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <input
                  name="q"
                  type="search"
                  placeholder="What needs fixing? e.g. leaking pipe"
                  aria-label="Search services"
                  className="h-10 w-full rounded-md border border-white/60 bg-white/60 pl-9 pr-3 text-sm shadow-sm outline-none backdrop-blur-md transition-colors focus:border-lime-brand focus:bg-white/85"
                />
              </form>
            </div>

            <div data-hero-cta className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/services">
                <Button size="lg" className="min-w-40">
                  <Wrench className="mr-2 h-4 w-4" /> Book a Service
                </Button>
              </Link>
              <Link href="/#find-work">
                <Button size="lg" variant="outline" className="min-w-40 border-lime-soft/50 text-lime-soft hover:bg-lime-soft/10 hover:text-lime-soft">
                  Find Work <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <a href="#ai-assistant" className="inline-flex">
                <Button size="lg" variant="ghost" className="text-soft-lime">
                  <Sparkles className="mr-2 h-4 w-4" /> AI Fix Assistant
                </Button>
              </a>
            </div>
          </div>
        </div>

        {/* Right — portrait + floating UI */}
        <div className="relative mt-4 lg:mt-0">
          <div data-hero-image className="relative mx-auto aspect-[4/5] max-w-md overflow-hidden rounded-3xl shadow-2xl lg:max-w-lg">
            <Image
              src="/images/hero-professional.png"
              alt="KAAMORA service professional in olive uniform with a wrench"
              fill
              priority
              sizes="(max-width: 1024px) 90vw, 460px"
              className="object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-olive-deep/70 to-transparent" />
          </div>

          <motion.div
            data-hero-float
            aria-hidden
            className="glass-dark absolute -left-3 top-10 hidden rounded-xl p-3 text-cream sm:block lg:-left-10"
            animate={reduced ? undefined : { y: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          >
            <p className="flex items-center gap-1.5 text-xs font-semibold text-soft-lime">
              <BadgeCheck className="h-3.5 w-3.5 text-lime-brand" /> Verified professionals
            </p>
            <p className="mt-1 text-[11px] text-cream/70">Documents reviewed by KAAMORA ops</p>
          </motion.div>

          <motion.div
            data-hero-float
            aria-hidden
            className="glass absolute -right-2 top-1/3 hidden rounded-xl p-3 sm:block lg:-right-6"
            animate={reduced ? undefined : { y: [0, 9, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
          >
            <p className="text-xs font-semibold">Plumbing · from ₹150</p>
            <p className="mt-1 text-[11px] text-muted-foreground">Tarajan · 3 pros available today</p>
          </motion.div>

          <motion.div
            data-hero-float
            aria-hidden
            className="glass absolute bottom-14 -left-4 hidden rounded-xl p-3 sm:block lg:-left-14"
            animate={reduced ? undefined : { y: [0, -6, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 1.6 }}
          >
            <p className="flex items-center gap-1.5 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-olive-forest" /> AI triage ready
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">Describe it, snap a photo, or speak</p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
