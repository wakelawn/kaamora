"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { gsap } from "@/lib/gsap";
import { ArrowUpRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryIcon } from "@/lib/category-icons";
import { cn } from "@/lib/utils";

export type GridCategory = {
  id: string; name: string; slug: string; description: string; icon: string; basePriceFrom: number;
  serviceCount: number;
};

export function ServicesGrid({ categories }: { categories: GridCategory[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-service-card]", {
        y: 28, opacity: 0, duration: 0.55, stagger: 0.05, ease: "power2.out",
        immediateRender: false, // never pre-hide content if the trigger doesn't fire
        scrollTrigger: { trigger: root.current, start: "top 78%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`/services?category=${cat.slug}`}
          onMouseEnter={() => setActive(cat.id)}
          onMouseLeave={() => setActive(null)}
          onFocus={() => setActive(cat.id)}
          onBlur={() => setActive(null)}
          aria-label={`Explore ${cat.name} services`}
        >
          <Card
            data-service-card
            className={cn(
              "group h-full border-border transition-all duration-200 hover:-translate-y-1 hover:border-lime-brand hover:shadow-lg",
              active === cat.id && "border-lime-brand shadow-md"
            )}
          >
            <CardContent className="flex h-full flex-col p-5">
              <div className="flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-olive-deep transition-colors group-hover:bg-olive-forest">
                  <CategoryIcon icon={cat.icon} className="h-5 w-5 text-lime-brand" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
              <h3 className="mt-4 text-base font-semibold">{cat.name}</h3>
              <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {cat.description}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-dashed border-border pt-3">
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
