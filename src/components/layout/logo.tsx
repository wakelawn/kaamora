import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * KAAMORA mark — from the official Brand Identity Kit.
 * Geometry: a vertical location pin forms the K stem (circular counter,
 * tapering to a point), two bold chevron bars complete the K, a wrench
 * crosses the monogram diagonally, and a small house glyph anchors the
 * base — trust (pin), repair (wrench), home (house).
 *
 * variant:
 *  - "dark"  → deep-olive tile, lime mark, cream wrench/house (dark surfaces)
 *  - "chip"  → lime tile, deep-olive mark (light surfaces, per kit chip lockup)
 */
export function KaamoraMark({
  className,
  size = 40,
  variant = "dark",
}: {
  className?: string;
  size?: number;
  variant?: "dark" | "chip";
}) {
  const tile = variant === "dark" ? "#151C08" : "#A4C639";
  const base = variant === "dark" ? "#A4C639" : "#151C08";
  const contrast = tile; // holes read as cutouts of the tile
  const accent = variant === "dark" ? "#F5F9DC" : "#151C08"; // wrench + house

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label="KAAMORA logo"
      className={cn("shrink-0", className)}
    >
      <rect width="120" height="120" rx="28" fill={tile} />
      {/* K stem — location pin */}
      <g fill={base}>
        <rect x="24" y="10" width="34" height="52" rx="16" />
        <path d="M24 50 L41 86 L58 50 Z" stroke={base} strokeWidth="8" strokeLinejoin="round" />
      </g>
      <circle cx="41" cy="28" r="9.5" fill={contrast} />
      {/* K arms — bold chevrons */}
      <g stroke={base} strokeWidth="16" strokeLinecap="round" fill="none">
        <line x1="58" y1="46" x2="87" y2="15" />
        <line x1="58" y1="52" x2="90" y2="93" />
      </g>
      {/* wrench across the monogram */}
      <g stroke={accent} fill="none" strokeLinecap="round">
        <line x1="33" y1="97" x2="79" y2="37" strokeWidth="10" />
        <circle
          cx="84"
          cy="29"
          r="12"
          strokeWidth="6.5"
          strokeDasharray="56.5 18.9"
          transform="rotate(-38 84 29)"
        />
      </g>
      {/* house glyph */}
      <path d="M14 92 L24 82.5 L34 92 L34 103 L14 103 Z" fill={accent} />
    </svg>
  );
}

/**
 * Wordmark per the kit: "KAAM" in ink/cream + "ORA" in Fresh Lime,
 * tagline "Making Local Work." in spaced caps below (optional).
 */
export function KaamoraWordmark({
  dark = false,
  size = "base",
  showTagline = false,
  className,
}: {
  dark?: boolean;
  size?: "base" | "lg";
  showTagline?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("flex flex-col leading-none", className)}>
      <span
        className={cn(
          "font-bold tracking-[0.14em]",
          size === "lg" ? "text-2xl" : "text-base sm:text-lg"
        )}
      >
        <span className={dark ? "text-cream" : "text-olive-deep"}>KAAM</span>
        <span className="text-lime-brand">ORA</span>
      </span>
      {showTagline && (
        <span
          className={cn(
            "mt-1.5 text-[10px] font-medium uppercase tracking-[0.24em]",
            dark ? "text-cream/70" : "text-olive-forest/80"
          )}
        >
          Making Local Work.
        </span>
      )}
    </span>
  );
}

export function KaamoraLogo({
  href = "/",
  size = 40,
  showTagline = false,
  dark = false,
  className,
}: {
  href?: string;
  size?: number;
  showTagline?: boolean;
  dark?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="KAAMORA home"
      className={cn("flex items-center gap-3 rounded-md focus-visible:outline-2", className)}
    >
      <KaamoraMark size={size} variant={dark ? "dark" : "chip"} />
      <KaamoraWordmark dark={dark} showTagline={showTagline} />
    </Link>
  );
}
