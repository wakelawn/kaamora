"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { MessageSquareText, UserSearch, FileCheck2, CheckCircle2 } from "lucide-react";
import { ScrollReveal } from "./scroll-reveal";

const STEPS = [
  {
    Icon: MessageSquareText,
    title: "Tell us what needs fixing.",
    body: "Describe the problem, add a photo or use voice input. The AI Fix Assistant suggests the right service category for you — or browse the catalogue directly.",
  },
  {
    Icon: UserSearch,
    title: "Find a suitable local professional.",
    body: "KAAMORA matches your location, category and timing with professionals working in your area. Compare experience, ratings and indicative prices.",
  },
  {
    Icon: FileCheck2,
    title: "Approve your quotation.",
    body: "The professional inspects and sends a line-by-line quotation — labour and materials, nothing hidden. Work starts only after you approve it.",
  },
  {
    Icon: CheckCircle2,
    title: "Get the job done.",
    body: "Track the visit, verify completion photos, confirm payment and leave a review. Your feedback shapes every professional's KAAMORA reputation.",
  },
];

export function HowItWorks() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !root.current) return;
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>("[data-step]");
      items.forEach((el, i) => {
        gsap.from(el, {
          y: 40, opacity: 0, duration: 0.6, ease: "power2.out", immediateRender: false,
          scrollTrigger: { trigger: el, start: "top 80%" },
        });
        gsap.to(el.querySelector("[data-step-line]"), {
          scaleY: 1, ease: "none", immediateRender: false,
          scrollTrigger: { trigger: items[i + 1] ?? el, start: i === items.length - 1 ? "top 90%" : "top center" },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root} className="relative mx-auto max-w-3xl">
      <ol className="relative space-y-10">
        {STEPS.map((step, i) => (
          <li key={step.title} data-step className="relative flex gap-5">
            <div className="relative flex flex-col items-center">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-olive-deep">
                <step.Icon className="h-5 w-5 text-lime-brand" aria-hidden />
              </span>
              {i < STEPS.length - 1 && (
                <span className="absolute top-12 bottom-[-2.5rem] w-px overflow-hidden bg-border">
                  <span data-step-line className="block h-full w-full origin-top scale-y-0 bg-lime-brand" />
                </span>
              )}
            </div>
            <div className="pb-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-olive-forest">
                Step {i + 1}
              </p>
              <h3 className="mt-1.5 text-lg font-semibold sm:text-xl">{step.title}</h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

// Re-exported server-friendly wrapper used by the landing page
export function HowItWorksSection() {
  return (
    <ScrollReveal>
      <HowItWorks />
    </ScrollReveal>
  );
}
