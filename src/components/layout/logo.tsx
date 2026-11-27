import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * KAAMORA official mark — location pin, stylized K, wrench, and home window.
 * Uses the official brand artwork in dark (lime + white on #151C08) and
 * light (#151C08 + cream on soft-lime/cream) variants.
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
  const src =
    variant === "dark"
      ? "/brand/logo-mark-dark.png"
      : "/brand/logo-mark-light.png";

  return (
    <img
      src={src}
      alt="KAAMORA"
      width={size}
      height={size}
      className={cn("shrink-0 object-contain", className)}
    />
  );
}

/**
 * Official KAAMORA wordmark: "KAAM" + "ORA" (#A4C639), with optional
 * "Making Local Work." tagline per the Brand Identity Kit.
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
          "font-extrabold tracking-[0.08em]",
          size === "lg" ? "text-2xl" : "text-base sm:text-lg"
        )}
      >
        <span className={dark ? "text-cream" : "text-olive-deep"}>KAAM</span>
        <span className="text-lime-brand">ORA</span>
      </span>
      {showTagline && (
        <span
          className={cn(
            "mt-1 text-[10px] font-medium tracking-[0.14em]",
            dark ? "text-cream/80" : "text-olive-forest"
          )}
        >
          Making Local Work.
        </span>
      )}
    </span>
  );
}

/**
 * Full lockup: official mark · vertical rule · wordmark (+ optional tagline).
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
