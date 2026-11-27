"use client";

import { useRef, useEffect } from "react";
import Link from "next/link";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "framer-motion";
import { Search, MapPin, Sparkles, Wrench, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import ParticleText from "./ParticleText";

export type HeroCity = { id: string; name: string; state: string };

export function Hero({ cities }: { cities: HeroCity[] }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !root.current) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from("[data-hero-label]", { y: 10, opacity: 0, duration: 0.4 })
        .from("[data-hero-word]", { y: 24, opacity: 0, duration: 0.55 }, "-=0.2")
        .from("[data-hero-sub]", { y: 12, opacity: 0, duration: 0.45 }, "-=0.3")
        .from("[data-hero-cta]", { y: 10, opacity: 0, duration: 0.4 }, "-=0.25");
    }, root);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <section ref={root} className="relative overflow-hidden bg-transparent pb-16 pt-16 text-cream sm:pb-24 sm:pt-24">
      {/* Subtle center vignette so typography stays crisp over the full-page GradientASCII */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(3,19,20,0.58)_0%,rgba(3,19,20,0.20)_62%,transparent_100%)]"
      />
      <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6">
        <p data-hero-label className="inline-flex items-center gap-2 rounded-full border border-[#8EB69B]/25 bg-[#0B2B26]/55 px-4 py-1.5 text-xs font-medium text-lime-soft backdrop-blur-xl shadow-[inset_0_1px_0_rgba(218,241,222,0.12)]">
          <span className="h-2 w-2 rounded-full bg-lime-brand" />
          Jorhat, Assam · Verified Local Trades
        </p>

        <h1
          data-hero-word
          className="mt-4 text-cream"
        >
          <ParticleText
            text={"Better Services.\nCloser to Home."}
            particleSize={2}
            density={4}
            color="currentColor"
            highlightColor="#8EB69B"
            highlightMode="motion"
            shape="circle"
            intro="gather"
            scatter={180}
            gatherDuration={1600}
            stagger={420}
            clickBurst
            burstStrength={1}
            pointerRepel={40}
            repelRadius={120}
            idleDrift={0.7}
            trigger="hover"
            fontSize="clamp(2.25rem, 6.2vw, 4.5rem)"
            fontWeight={800}
            fontFamily="inherit"
            glow
            className="h-[180px] sm:h-[220px] lg:h-[240px]"
          />
        </h1>

        <p data-hero-sub className="mx-auto mt-6 max-w-[52ch] text-base leading-relaxed text-cream/85 sm:text-lg">
          Trusted plumbers, electricians, carpenters and technicians in your neighbourhood — with
          line-item quotations approved before work starts.
        </p>

        {/* Centered unified frosted glass search bar */}
        <div className="mx-auto mt-9 flex max-w-2xl flex-col gap-2 rounded-xl border border-[#8EB69B]/25 bg-[#0B2B26]/55 p-1.5 text-cream shadow-[0_16px_48px_rgba(3,19,20,0.55),inset_0_1px_0_rgba(218,241,222,0.14)] backdrop-blur-2xl sm:flex-row sm:items-center">
          <Select defaultValue={cities[0]?.id ?? ""}>
            <SelectTrigger className="h-11 w-full border-0 bg-olive-hover font-medium text-cream shadow-none sm:w-44" aria-label="Select city">
              <MapPin className="mr-1.5 h-4 w-4 shrink-0 text-lime-brand" />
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
          <form action="/services" method="get" className="relative flex flex-1 items-center gap-1.5">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-cream/55" aria-hidden />
            <input
              name="q"
              type="search"
              placeholder="What needs fixing? e.g. leaking pipe, inverter, AC"
              aria-label="Search services"
              className="h-11 w-full rounded-lg bg-transparent pl-9 pr-3 text-sm text-cream placeholder:text-cream/55 outline-none"
            />
            <Button type="submit" size="sm" className="h-9 shrink-0 px-5 font-semibold">
              Search
            </Button>
          </form>
        </div>

        <div data-hero-cta className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href="/services">
            <Button size="lg" className="min-w-40 font-semibold">
              <Wrench className="mr-2 h-4 w-4" /> Book a Service
            </Button>
          </Link>
          <a href="#ai-assistant">
            <Button size="lg" variant="outline" className="border-lime-brand/40 bg-olive-deep/60 text-lime-soft backdrop-blur-md hover:bg-olive-hover hover:text-lime-soft">
              <Sparkles className="mr-2 h-4 w-4 text-lime-brand" /> AI Fix Assistant
            </Button>
          </a>
          <a href="#directory">
            <Button size="lg" variant="ghost" className="text-cream/85 hover:bg-olive-hover/70 hover:text-lime-soft">
              Full Directory <ArrowDown className="ml-1.5 h-4 w-4" />
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
}
