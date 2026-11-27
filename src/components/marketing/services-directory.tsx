import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { GridCategory } from "./services-grid";

export function ServicesDirectory({ categories }: { categories: GridCategory[] }) {
  return (
    <div className="divide-y divide-border border-y border-border">
      {categories.map((cat, idx) => {
        const num = String(idx + 1).padStart(2, "0");
        return (
          <Link
            key={cat.id}
            href={`/services?category=${cat.slug}`}
            className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-4 py-4 transition-colors hover:bg-olive-hover/70 sm:grid-cols-[3.5rem_14rem_1fr_auto_auto] sm:px-3"
          >
            <span className="font-mono text-xs font-semibold tabular-nums text-lime-brand">
              {num}
            </span>
            <span className="text-base font-bold tracking-tight text-cream group-hover:text-lime-soft">
              {cat.name}
            </span>
            <span className="hidden truncate text-sm text-muted-foreground sm:block">
              {cat.description}
            </span>
            <span className="hidden text-xs font-semibold tabular-nums text-lime-soft sm:block">
              {cat.basePriceFrom > 0 ? `from ₹${cat.basePriceFrom}` : `${cat.serviceCount} services`}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-cream group-hover:text-lime-brand">
              Explore <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
