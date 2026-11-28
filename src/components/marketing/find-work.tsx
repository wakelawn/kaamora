import Link from "next/link";
import Image from "next/image";
import { Wallet, Star, CalendarClock, TrendingUp, ArrowRight, BadgeCheck, FileCheck2, LifeBuoy, Scale, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollReveal } from "./scroll-reveal";
import SpotlightCard from "@/components/ui/SpotlightCard";

const BENEFITS = [
  {
    Icon: Wallet,
    title: "Get more local jobs",
    body: "Requests from households and shops in your own locality — matched by skill category, service radius and availability.",
  },
  {
    Icon: Star,
    title: "Build your digital reputation",
    body: "Every completed job and review strengthens your Digital Passport — a portable profile you can share anywhere with a QR code.",
  },
  {
    Icon: CalendarClock,
    title: "Manage your own availability",
    body: "Go online when you want work and offline when you don't. You control the schedule and the areas you cover.",
  },
  {
    Icon: TrendingUp,
    title: "Transparent quotations & payments",
    body: "Quote line-by-line, get customer approval before starting, and see every confirmed earning in your dashboard.",
  },
];

const TRUST = [
  {
    Icon: BadgeCheck,
    title: "Worker verification process",
    body: "Professionals submit identity and skill documents, reviewed case-by-case by the KAAMORA operations team. Only profiles whose verification is recorded in the system carry the verified badge — the badge always reflects a real review, not a marketing claim.",
  },
  {
    Icon: FileCheck2,
    title: "Transparent pricing & approved quotations",
    body: "Nothing is charged without a quotation the customer has explicitly approved. Labour and material lines are itemised, so families know exactly what they are paying for before work begins.",
  },
  {
    Icon: Check,
    title: "OTP-confirmed job completion",
    body: "Jobs move to COMPLETED only after the customer verifies the work on their booking page, with completion photographs from the professional attached to the record.",
  },
  {
    Icon: LifeBuoy,
    title: "Customer support & dispute resolution",
    body: "A dedicated support channel plus a formal dispute flow: either side can raise a dispute, administrators review evidence and arbitrate, and every decision is audit-logged.",
  },
];

export function FindWork() {
  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      <ScrollReveal>
        <div className="relative overflow-hidden rounded-3xl">
          <Image
            src="/images/pump-repair.png"
            alt="Technician in KAAMORA olive uniform repairing a water pump"
            width={1344}
            height={768}
            sizes="(max-width: 1024px) 100vw, 620px"
            className="h-full w-full object-cover"
          />
        </div>
      </ScrollReveal>
      <ScrollReveal className="lg:pl-6">
        <h2 className="text-3xl font-bold tracking-[-0.02em] text-cream sm:text-4xl">
          Your skill. Your city. Your business.
        </h2>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
          KAAMORA is building the digital ecosystem for independent skilled workers in smaller cities —
          steady local demand, a portable professional identity and payments that respect your work.
        </p>
        <ul className="mt-7 grid gap-5 sm:grid-cols-2">
          {BENEFITS.map((b) => (
            <li key={b.title} className="flex gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-olive-line bg-card text-lime-brand">
                <b.Icon className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <p className="text-sm font-semibold text-cream">{b.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{b.body}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-8">
          <Link href="/register">
            <Button size="lg" className="font-semibold">
              Become a KAAMORA Professional <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </ScrollReveal>
    </div>
  );
}

export function TrustSafety() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
      <ScrollReveal>
        <div className="grid gap-4 sm:grid-cols-2">
          {TRUST.map((t) => (
            <SpotlightCard
              key={t.title}
              theme="dark"
              spotlightColor="#8EB69B"
              intensity={0.15}
              spotlightSize={240}
              softness={0.7}
              borderGlow={0.6}
              proximity={80}
              smoothing={0.3}
              flare
              className="p-5"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-olive-line bg-olive-deep text-lime-brand">
                <t.Icon className="h-4 w-4" aria-hidden />
              </span>
              <h3 className="mt-3 text-sm font-semibold text-lime-soft">{t.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t.body}</p>
            </SpotlightCard>
          ))}
        </div>
      </ScrollReveal>
      <ScrollReveal>
        <div className="relative overflow-hidden rounded-3xl">
          <Image
            src="/images/plumbing-work.png"
            alt="Plumber in KAAMORA uniform repairing a kitchen sink"
            width={1344}
            height={768}
            sizes="(max-width: 1024px) 100vw, 560px"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-olive-deep/85 p-4 text-cream">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Scale className="h-4 w-4 text-lime-brand" />
              Every state change, approval and arbitration is recorded on the booking timeline
            </p>
          </div>
        </div>
      </ScrollReveal>
    </div>
  );
}
