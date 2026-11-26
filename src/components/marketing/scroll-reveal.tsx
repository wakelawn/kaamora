"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "framer-motion";

/**
 * Tiny wrapper that fades content in when it scrolls into view.
 * GSAP-driven for the marketing page; no-ops with reduced motion.
 */
export function ScrollReveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !ref.current) return;
    const ctx = gsap.context(() => {
      // `from` + immediateRender:false keeps content visible if the
      // scroll trigger never fires (headless, print, edge browsers).
      gsap.from(ref.current, {
        opacity: 0, y: 28, duration: 0.65, ease: "power2.out", immediateRender: false,
        scrollTrigger: { trigger: ref.current, start: "top 82%" },
      });
    }, ref);
    return () => ctx.revert();
  }, [reduced]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
