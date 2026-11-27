"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon } from "@/lib/category-icons";

export type GridCategory = {
  id: string; name: string; slug: string; description: string; icon: string; basePriceFrom: number;
  serviceCount: number;
};

export function ServicesGrid({ categories }: { categories: GridCategory[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`/services?category=${cat.slug}`}
          aria-label={`Explore ${cat.name} services`}
          className="group block focus-visible:outline-none"
        >
          <Card className="h-full border-border bg-card transition-colors duration-150 group-hover:border-olive-forest group-focus-visible:border-olive-forest">
            <CardContent className="flex h-full flex-col p-5">
              <div className="flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-olive-deep transition-colors group-hover:bg-olive-forest">
                  <CategoryIcon icon={cat.icon} className="h-5 w-5 text-lime-brand" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-olive-deep">{cat.name}</h3>
              <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {cat.description}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-border pt-3 tabular-nums">
                <p className="text-xs text-muted-foreground">
                  {cat.serviceCount} services
                </p>
                {cat.basePriceFrom > 0 && (
                  <p className="text-sm font-semibold text-olive-forest">
                    from ₹{cat.basePriceFrom}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}
