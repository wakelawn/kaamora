"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, LogIn, Sparkles } from "lucide-react";
import { KaamoraLogo, KaamoraMark, KaamoraWordmark } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export type NavUser = { name: string; role: "CUSTOMER" | "PROFESSIONAL" | "ADMIN" } | null;

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#community-fix", label: "Community Fix" },
  { href: "/#find-work", label: "For Professionals" },
  { href: "/#trust", label: "About" },
];

const DASHBOARD_BY_ROLE = { CUSTOMER: "/customer", PROFESSIONAL: "/professional", ADMIN: "/admin" };

export function MarketingNav({ user }: { user: NavUser }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-all duration-300",
        scrolled ? "glass-bar shadow-lg" : "bg-olive-deep/85 backdrop-blur-md"
      )}
    >
      <nav aria-label="Main navigation" className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="KAAMORA home" className="flex items-center gap-3 rounded-md focus-visible:outline-2">
          <KaamoraMark size={36} variant="dark" />
          <span aria-hidden className="h-8 w-px self-center bg-cream/25" />
          <KaamoraWordmark dark />
        </Link>

        <ul className="hidden items-center gap-1 xl:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-cream/80 transition-colors hover:bg-olive-hover hover:text-cream"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Link href="/#ai-assistant" className="hidden lg:block">
            <Button variant="ghost" size="sm" className="text-lime-soft hover:bg-olive-hover hover:text-lime-soft">
              <Sparkles className="mr-1.5 h-4 w-4 text-lime-brand" /> AI Fix Assistant
            </Button>
          </Link>
          {user ? (
            <Link href={DASHBOARD_BY_ROLE[user.role]}>
              <Button size="sm" variant="outline" className="hidden border-olive-line bg-olive-hover/50 text-cream hover:bg-olive-hover hover:text-cream sm:inline-flex">
                My dashboard
              </Button>
            </Link>
          ) : (
            <Link href="/login" className="hidden sm:block">
              <Button variant="outline" size="sm" className="border-olive-line bg-olive-hover/50 text-cream hover:bg-olive-hover hover:text-cream">
                <LogIn className="mr-1.5 h-4 w-4" /> Login
              </Button>
            </Link>
          )}
          <Link href={user ? `${DASHBOARD_BY_ROLE[user.role]}/services` : "/services"}>
            <Button size="sm" className="font-semibold">Book a Service</Button>
          </Link>

          {/* Mobile menu */}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="border-olive-line bg-olive-hover/50 text-cream hover:bg-olive-hover xl:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[min(20rem,85vw)] border-l border-olive-line bg-olive-deep text-cream">
              <SheetHeader>
                <SheetTitle className="text-left">
                  <KaamoraLogo size={32} dark />
                </SheetTitle>
              </SheetHeader>
              <div className="mt-2 flex flex-col gap-1 px-2">
                {LINKS.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="rounded-lg px-3 py-3 text-base font-medium text-cream/85 transition-colors hover:bg-olive-hover hover:text-cream"
                  >
                    {l.label}
                  </Link>
                ))}
                <div className="my-2 border-t border-olive-line" />
                {user ? (
                  <Link href={DASHBOARD_BY_ROLE[user.role]} onClick={() => setOpen(false)}>
                    <Button className="w-full">My dashboard</Button>
                  </Link>
                ) : (
                  <>
                    <Link href="/login" onClick={() => setOpen(false)}>
                      <Button variant="outline" className="w-full border-olive-line bg-olive-hover/50 text-cream hover:bg-olive-hover">Login</Button>
                    </Link>
                    <Link href="/register" onClick={() => setOpen(false)} className="mt-2">
                      <Button className="w-full">Book a Service</Button>
                    </Link>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
