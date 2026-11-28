import Link from "next/link";
import { MapPin, Mail, Phone, ShieldCheck } from "lucide-react";
import { KaamoraMark } from "@/components/layout/logo";

const SERVICE_LINKS = [
  { href: "/services?category=plumbing", label: "Plumbing" },
  { href: "/services?category=electrical", label: "Electrical" },
  { href: "/services?category=carpentry", label: "Carpentry" },
  { href: "/services?category=appliance-repair", label: "Appliance Repair" },
  { href: "/services", label: "All services" },
];

const COMPANY_LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#community-fix", label: "Community Fix" },
  { href: "/#find-work", label: "For professionals" },
  { href: "/#trust", label: "Trust & safety" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[#8EB69B]/18 bg-[#031314]/80 text-cream backdrop-blur-xl">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <KaamoraMark size={40} />
            <div>
              <p className="text-lg font-bold tracking-[0.14em] text-cream">
                KAAM<span className="text-lime-brand">ORA</span>
              </p>
              <p className="mt-0.5 text-[10px] uppercase tracking-[0.28em] text-cream/70">Making Local Work.</p>
            </div>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-cream/70">
            Hyperlocal services for India&apos;s Tier 2 and Tier 3 cities — trusted professionals, community
            bookings and urgent repairs, starting in Jorhat, Assam.
          </p>
          {(process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_DEMO_MODE === "true") && (
            <p className="inline-flex items-center gap-2 rounded-full bg-olive-forest/60 px-3 py-1.5 text-xs font-medium text-lime-soft">
              <ShieldCheck className="h-3.5 w-3.5" /> Demo build — data shown is seeded for demonstration
            </p>
          )}
        </div>

        <div>
          <p className="text-sm font-semibold text-lime-soft">Services</p>
          <ul className="mt-4 space-y-2.5">
            {SERVICE_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm text-cream/75 transition-colors hover:text-lime-soft">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-lime-soft">Company</p>
          <ul className="mt-4 space-y-2.5">
            {COMPANY_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-sm text-cream/75 transition-colors hover:text-lime-soft">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/privacy" className="text-sm text-cream/75 transition-colors hover:text-lime-soft">Privacy policy</Link>
            </li>
            <li>
              <Link href="/terms" className="text-sm text-cream/75 transition-colors hover:text-lime-soft">Terms of service</Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-lime-soft">Contact</p>
          <ul className="mt-4 space-y-3 text-sm text-cream/75">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-lime-brand" />
              KAAMORA Operations, Jorhat, Assam — 785001
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-lime-brand" />
              <a href="mailto:hello@kaamora.example" className="hover:text-lime-soft">hello@kaamora.example</a>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-lime-brand" />
              <span>Support: 1800-XXX-KAAM (demo)</span>
            </li>
          </ul>
          <div className="mt-5 flex gap-3">
            {["X", "IG", "FB", "IN"].map((s) => (
              <span
                key={s}
                aria-label={`${s} (demo link)`}
                title="Demo link"
                className="flex h-9 w-9 cursor-default items-center justify-center rounded-full bg-olive-forest/50 text-xs font-semibold text-cream/80"
              >
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-olive-line">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-cream/50 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} KAAMORA. Making Local Work.</p>
          <p>
            {process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_DEMO_MODE === "true"
              ? "Development / Demo environment — Jorhat seed data."
              : "Jorhat, Assam — Verified Local Services."}
          </p>
        </div>
      </div>
    </footer>
  );
}
