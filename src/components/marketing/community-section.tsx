"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "@/lib/gsap";
import { Users, Clock, MapPin, ArrowRight, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import SpotlightCard from "@/components/ui/SpotlightCard";
import { cn } from "@/lib/utils";

export type CommunityCard = {
  id: string;
  code: string;
  title: string;
  categoryName: string;
  localityName: string;
  cityName: string;
  participants: number;
  target: number;
  deadline: string;
  status: string;
};

function daysLeft(deadline: string): string {
  const diff = new Date(deadline).getTime() - Date.now();
  if (diff <= 0) return "closed";
  const d = Math.ceil(diff / 86400000);
  return d === 1 ? "1 day left" : `${d} days left`;
}

export function CommunitySection({ requests }: { requests: CommunityCard[] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !root.current) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-community-card]", {
        y: 26, opacity: 0, duration: 0.5, stagger: 0.08, ease: "power2.out",
        immediateRender: false, // never pre-hide content if the trigger doesn't fire
        scrollTrigger: { trigger: root.current, start: "top 75%" },
      });
      gsap.from("[data-community-progress]", {
        width: 0, duration: 1.1, ease: "power3.out", immediateRender: false,
        scrollTrigger: { trigger: root.current, start: "top 65%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const statusLabel: Record<string, string> = {
    OPEN: "Open to join",
    GROUPED: "Group ready — seeking quotation",
    PROFESSIONAL_ASSIGNED: "Professional assigned",
    QUOTATION_SUBMITTED: "Group quotation received",
  };

  return (
    <div ref={root} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {requests.map((r) => {
        const pct = Math.min(100, Math.round((r.participants / Math.max(1, r.target)) * 100));
        return (
          <SpotlightCard
            key={r.id}
            data-community-card
            theme="dark"
            spotlightColor="#8EB69B"
            intensity={0.15}
            spotlightSize={240}
            softness={0.7}
            borderGlow={0.6}
            proximity={80}
            smoothing={0.3}
            flare
            className="p-5"
          >
            <article className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-tint px-2.5 py-1 text-xs font-semibold text-lime-soft">
                <Tag className="h-3 w-3 text-lime-brand" /> {r.categoryName}
              </span>
              <span className="text-xs font-medium text-muted-foreground">{statusLabel[r.status] ?? r.status}</span>
            </div>
            <h3 className="mt-3 text-base font-semibold leading-snug">{r.title}</h3>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" /> {r.localityName}, {r.cityName}
            </p>

            <div className="mt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                  <Users className="h-3.5 w-3.5 text-lime-brand" />
                  {r.participants} of {r.target} households
                </span>
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" /> {daysLeft(r.deadline)}
                </span>
              </div>
              <div className="mt-2">
                <Progress
                  value={pct}
                  data-community-progress
                  aria-label={`${pct}% of target participants joined`}
                  className={cn("h-2.5", pct >= 100 && "bg-olive-forest")}
                />
                <p className="mt-1.5 text-[11px] text-muted-foreground">{pct}% of target joined</p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-dashed border-border pt-4">
              <p className="text-[11px] leading-snug text-muted-foreground">
                Group pricing is set by the professional&apos;s quotation — savings are shown once a real
                group quotation arrives.
              </p>
            </div>
            <Link href="/customer/community" className="mt-3">
              <Button size="sm" className="w-full">
                {r.status === "OPEN" ? "Join Group" : "View group"} <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </Link>
            </article>
          </SpotlightCard>
        );
      })}
      {requests.length === 0 && (
        <p className="col-span-full rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No open community requests right now — start one from your dashboard.
        </p>
      )}
    </div>
  );
}
