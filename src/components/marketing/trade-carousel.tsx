"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, MoveHorizontal, X } from "lucide-react";
import { CategoryIcon } from "@/lib/category-icons";
import { Button } from "@/components/ui/button";
import SpotlightCard from "@/components/ui/SpotlightCard";
import type { GridCategory } from "./services-grid";

export function TradeCarousel({ categories }: { categories: GridCategory[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragState = useRef({ startX: 0, scrollLeft: 0, moved: false });
  const [selected, setSelected] = useState<GridCategory | null>(null);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!trackRef.current) return;
    setDragging(true);
    dragState.current = {
      startX: e.pageX - trackRef.current.offsetLeft,
      scrollLeft: trackRef.current.scrollLeft,
      moved: false,
    };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging || !trackRef.current) return;
    const x = e.pageX - trackRef.current.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.4;
    if (Math.abs(walk) > 6) dragState.current.moved = true;
    trackRef.current.scrollLeft = dragState.current.scrollLeft - walk;
  }

  function onPointerUp() {
    setDragging(false);
  }

  function scrollByCard(dir: -1 | 1) {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir * 320, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <div className="mx-auto mb-4 flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <p className="inline-flex items-center gap-2 text-xs font-medium text-lime-soft/85">
          <MoveHorizontal className="h-4 w-4 text-lime-brand" aria-hidden />
          Click &amp; drag or use arrows to explore trades
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Scroll trades left"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-olive-line bg-card text-cream transition-colors hover:border-lime-brand hover:text-lime-soft"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Scroll trades right"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-olive-line bg-card text-cream transition-colors hover:border-lime-brand hover:text-lime-soft"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        className={`scroll-thin flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-6 select-none sm:px-6 lg:px-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {categories.map((cat, idx) => {
          const num = String(idx + 1).padStart(2, "0");
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                if (!dragState.current.moved) setSelected(cat);
              }}
              className="group shrink-0 snap-start text-left focus-visible:outline-none"
            >
              <SpotlightCard
                theme="dark"
                spotlightColor="#DAF1DE"
                intensity={0.14}
                spotlightSize={240}
                softness={0.7}
                shape="circle"
                borderGlow={0.6}
                proximity={80}
                smoothing={0.3}
                flare
                className="flex h-[340px] w-[260px] flex-col justify-between p-6 transition-transform duration-200 group-hover:-translate-y-1 sm:w-[280px]"
              >
                <div className="flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold tabular-nums text-lime-brand">
                      {num}
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-olive-deep text-lime-brand transition-colors group-hover:bg-lime-brand group-hover:text-olive-deep">
                      <CategoryIcon icon={cat.icon} className="h-5 w-5" />
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold tracking-tight text-cream group-hover:text-lime-soft">
                      {cat.name}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-cream/70">
                      {cat.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-olive-line pt-4 tabular-nums">
                    <span className="text-xs text-cream/65">
                      {cat.serviceCount} services
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-lime-soft">
                      {cat.basePriceFrom > 0 ? `from ₹${cat.basePriceFrom}` : "Explore"}
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                </div>
              </SpotlightCard>
            </button>
          );
        })}
      </div>

      {/* Spotlight modal when a trade tile is clicked */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="spotlight-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-olive-deep/85 p-4 backdrop-blur-md"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-lime-brand/35 bg-card p-6 text-cream shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-olive-deep text-lime-brand">
                  <CategoryIcon icon={selected.icon} className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-lime-brand">
                    {selected.serviceCount} local services
                  </p>
                  <h3 id="spotlight-title" className="text-2xl font-bold tracking-tight text-cream">
                    {selected.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close spotlight"
                className="rounded-lg p-1.5 text-cream/60 hover:bg-olive-hover hover:text-cream"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-cream/75">
              {selected.description}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl border border-olive-line bg-olive-deep/70 p-4 tabular-nums">
              <div>
                <p className="text-xs text-cream/65">Indicative labour</p>
                <p className="mt-0.5 text-lg font-bold text-cream">
                  {selected.basePriceFrom > 0 ? `from ₹${selected.basePriceFrom}` : "Quote-based"}
                </p>
              </div>
              <div>
                <p className="text-xs text-cream/65">Pricing model</p>
                <p className="mt-0.5 text-lg font-bold text-lime-soft">Approved quote</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={`/services?category=${selected.slug}`} className="flex-1">
                <Button className="w-full font-semibold">
                  Browse {selected.name} pros <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Button variant="outline" onClick={() => setSelected(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
