import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * KAAMORA brand lockup — K letterform + location pin + house silhouette +
 * wrench, drawn inline so it renders crisply at any size without asset loads.
 */
export function KaamoraMark({ className, size = 40 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      role="img"
      aria-label="KAAMORA logo"
      className={cn("shrink-0", className)}
    >
      <rect width="96" height="96" rx="22" className="fill-olive-deep" />
      <rect x="16" y="23" width="8.5" height="50" rx="3" className="fill-cream" />
      <g stroke="#F5F9DC" strokeWidth="8" strokeLinecap="round">
        <line x1="24" y1="47" x2="37" y2="25" />
        <line x1="24" y1="49" x2="38" y2="71" />
      </g>
      <path
        d="M66 16c-12.2 0-21 8.8-21 20.4C45 51.5 66 66 66 66s21-14.5 21-29.6C87 24.8 78.2 16 66 16z"
        className="fill-lime-brand"
      />
      <circle cx="66" cy="36" r="10.5" className="fill-olive-deep" />
      <path d="M59.5 38.5 66 32.2l6.5 6.3v7.2h-13z" className="fill-cream" />
      <g stroke="#F5F9DC" fill="none" strokeLinecap="round">
        <line x1="56" y1="70" x2="73.5" y2="53.5" strokeWidth="4.6" />
        <circle cx="79.5" cy="48" r="6.2" strokeWidth="3.8" strokeDasharray="30 9" transform="rotate(215 79.5 48)" />
      </g>
    </svg>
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
      <KaamoraMark size={size} />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "brand-wordmark text-base tracking-[0.18em] sm:text-lg",
            dark ? "text-cream" : "text-foreground"
          )}
        >
          KAAMORA
        </span>
        {showTagline && (
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.22em] text-lime-brand">
            Making Local Work
          </span>
        )}
      </span>
    </Link>
  );
}
