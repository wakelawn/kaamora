import Link from "next/link";
import type { Metadata } from "next";
import { KaamoraLogo, KaamoraMark } from "@/components/layout/logo";

export const metadata: Metadata = { title: "Sign in" };

const TRUST_POINTS = [
  {
    title: "Local professionals, verified",
    body: "Skill categories, experience and documents reviewed by the KAAMORA operations team before a professional is marked verified.",
  },
  {
    title: "Quotations you approve first",
    body: "Every job moves only after you approve a line-by-line quotation — labour and materials, no surprise charges.",
  },
  {
    title: "Built for Tier 2 & Tier 3 cities",
    body: "Starting with Jorhat, Assam — community bookings, urgent repairs and regional-language support designed for smaller cities.",
  },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel — Deep Olive (60% surface) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-olive-deep p-10 text-cream lg:flex">
        <KaamoraLogo href="/" size={44} showTagline dark />
        <div className="max-w-md space-y-8">
          <h1 className="text-4xl font-semibold leading-tight">
            Better Services. <span className="text-lime-brand">Closer to Home.</span>
          </h1>
          <ul className="space-y-6">
            {TRUST_POINTS.map((p) => (
              <li key={p.title}>
                <p className="font-semibold text-soft-lime">{p.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-cream/70">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs uppercase tracking-[0.28em] text-cream/40">
          Making Local Work · Jorhat, Assam
        </p>
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-lime-brand/10 blur-2xl"
        />
      </aside>

      {/* Form panel — Cream White surface */}
      <main className="flex flex-1 flex-col px-4 py-8 sm:px-10 lg:justify-center">
        <div className="mb-8 flex items-center justify-between lg:hidden">
          <Link href="/" aria-label="KAAMORA home">
            <KaamoraMark size={44} />
          </Link>
          <Link href="/" className="text-sm font-medium text-lime-soft hover:underline">
            Back to home
          </Link>
        </div>
        <div className="mx-auto w-full max-w-md rounded-2xl border border-white/40 bg-cream-card/95 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-2xl sm:p-8">
          <div className="mb-6 hidden justify-center lg:flex">
            <KaamoraLogo href="/" size={40} showTagline dark />
          </div>
          {children}
        </div>
        <p className="mt-6 text-center text-xs text-cream/60 lg:hidden">
          Making Local Work · Jorhat, Assam
        </p>
      </main>
    </div>
  );
}
