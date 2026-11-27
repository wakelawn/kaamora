import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * KAAMORA mark — from the official logo artwork.
 * Geometry: a tilted teardrop location pin (circular counter) forms the
 * upper-left arm of a bold X, an outlined open-end wrench crosses the
 * monogram diagonally, and a small house with a four-pane window anchors
 * the base — trust (pin), repair (wrench), home (house).
 * The mark is borderless (transparent) per the artwork; colours flip by
 * surface:
 *  - "dark" → lime shapes + cream wrench, for dark surfaces
 *  - "chip" → deep-olive shapes, for light surfaces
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
  const base = variant === "dark" ? "#A4C639" : "#151C08"; // pin, X arms, house
  const accent = variant === "dark" ? "#F5F9DC" : "#151C08"; // wrench outline
  const surface = variant === "dark" ? "#151C08" : "#F5F9DC"; // holes + window cross

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label="KAAMORA logo"
      className={cn("shrink-0", className)}
    >
      {/* tilted teardrop pin — upper-left arm of the X */}
      <g transform="rotate(45 30 26)">
        <path
          d="M30 74 C21 61 11 46 11 27 A19 19 0 1 1 49 27 C49 46 39 61 30 74 Z"
          fill={base}
        />
      </g>
      <circle cx="30" cy="26" r="8" fill={surface} />
      {/* bold X arms */}
      <g stroke={base} strokeWidth="28" strokeLinecap="round" fill="none">
        <line x1="58" y1="50" x2="90" y2="18" />
        <line x1="58" y1="56" x2="88" y2="86" />
      </g>
      {/* house with four-pane window */}
      <path d="M52 92 L70 80 L88 92 L88 112 L52 112 Z" fill={base} />
      <g stroke={surface} strokeWidth="3.5" fill="none">
        <line x1="70" y1="82" x2="70" y2="112" />
        <line x1="52" y1="97" x2="88" y2="97" />
      </g>
      {/* outlined open-end wrench across the monogram */}
      <g fill="none" strokeLinecap="round">
        <line x1="30" y1="92" x2="76" y2="40" stroke={accent} strokeWidth="9" />
        <line x1="30" y1="92" x2="76" y2="40" stroke={surface} strokeWidth="3" />
        <circle
          cx="82"
          cy="33"
          r="11"
          stroke={accent}
          strokeWidth="5"
          strokeDasharray="52 17"
          transform="rotate(-40 82 33)"
        />
        <circle
          cx="82"
          cy="33"
          r="11"
          stroke={surface}
          strokeWidth="1.5"
          strokeDasharray="52 17"
          transform="rotate(-40 82 33)"
        />
      </g>
    </svg>
  );
}

/**
 * Wordmark per the artwork: "KAAM" in cream/ink + "ORA" in Fresh Lime,
 * tagline "Making Local Work." in wide-spaced caps below (optional).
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
            "mt-1.5 text-[10px] font-medium uppercase tracking-[0.28em]",
            dark ? "text-cream/80" : "text-olive-forest/80"
          )}
        >
          Making Local Work.
        </span>
      )}
    </span>
  );
}

/**
 * Full lockup: mark · vertical divider · wordmark (+ optional tagline),
 * matching the artwork's rule-separated arrangement.
 */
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
      <span
        aria-hidden
        className={cn("h-8 w-px self-center", dark ? "bg-cream/30" : "bg-olive-deep/25")}
      />
      <KaamoraWordmark dark={dark} showTagline={showTagline} />
    </Link>
  );
}
