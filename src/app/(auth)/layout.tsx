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
          <h1 className="text-4xl font-bold leading-tight tracking-[-0.02em] text-cream">
            Better services, closer to home.
          </h1>
          <ul className="space-y-6">
            {TRUST_POINTS.map((p) => (
              <li key={p.title}>
                <p className="font-semibold text-lime-soft">{p.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-cream/75">{p.body}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-cream/50">
          Making Local Work · Jorhat, Assam
        </p>
      </aside>

      {/* Form panel — Frosted dark surface */}
      <main className="flex flex-1 flex-col bg-[#031314] px-4 py-8 text-cream sm:px-10 lg:justify-center">
        <div className="mb-8 flex items-center justify-between lg:hidden">
          <Link href="/" aria-label="KAAMORA home">
            <KaamoraMark size={44} variant="dark" />
          </Link>
          <Link href="/" className="text-sm font-medium text-lime-brand hover:underline">
            Back to home
          </Link>
        </div>
        <div className="mx-auto w-full max-w-md rounded-2xl border border-[#8EB69B]/20 bg-[#0B2B26]/65 p-5 text-cream shadow-[0_16px_48px_rgba(3,19,20,0.55),inset_0_1px_0_rgba(218,241,222,0.10)] backdrop-blur-xl sm:p-8">
          <div className="mb-6 hidden justify-center lg:flex">
            <KaamoraLogo href="/" size={40} showTagline dark />
          </div>
          {children}
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground lg:hidden">
          Making Local Work · Jorhat, Assam
        </p>
      </main>
    </div>
  );
}
