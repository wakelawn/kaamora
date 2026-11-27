"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, LogIn, Sparkles } from "lucide-react";
import { KaamoraLogo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet";
import PillNav from "./PillNav";

export type NavUser = { name: string; role: "CUSTOMER" | "PROFESSIONAL" | "ADMIN" } | null;

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#community-fix", label: "Community Fix" },
  { href: "/#find-work", label: "For Pros" },
  { href: "/#trust", label: "About" },
];

const DASHBOARD_BY_ROLE = { CUSTOMER: "/customer", PROFESSIONAL: "/professional", ADMIN: "/admin" };

export function MarketingNav({ user }: { user: NavUser }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const rightSlot = (
    <>
      <Link href="/#ai-assistant" className="hidden lg:block">
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full text-lime-soft hover:bg-[#163832] hover:text-cream"
        >
          <Sparkles className="mr-1.5 h-3.5 w-3.5 text-lime-brand" /> AI Assistant
        </Button>
      </Link>
      {user ? (
        <Link href={DASHBOARD_BY_ROLE[user.role]}>
          <Button
            size="sm"
            variant="outline"
            className="hidden rounded-full border-[#8EB69B]/30 bg-[#031314]/60 text-cream hover:bg-[#163832] hover:text-cream sm:inline-flex"
          >
            Dashboard
          </Button>
        </Link>
      ) : (
        <Link href="/login" className="hidden sm:block">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full border-[#8EB69B]/30 bg-[#031314]/60 text-cream hover:bg-[#163832] hover:text-cream"
          >
            <LogIn className="mr-1.5 h-3.5 w-3.5" /> Login
          </Button>
        </Link>
      )}
      <Link href={user ? `${DASHBOARD_BY_ROLE[user.role]}/services` : "/services"}>
        <Button size="sm" className="rounded-full px-4 font-semibold">
          Book a Service
        </Button>
      </Link>

      {/* Mobile menu */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="rounded-full border-[#8EB69B]/30 bg-[#031314]/60 text-cream hover:bg-[#163832] xl:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-[min(20rem,85vw)] border-l border-[#8EB69B]/20 bg-[#031314]/95 text-cream backdrop-blur-2xl">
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
                className="rounded-lg px-3 py-3 text-base font-medium text-cream/85 transition-colors hover:bg-[#163832] hover:text-cream"
              >
                {l.label}
              </Link>
            ))}
            <div className="my-2 border-t border-[#163832]" />
            {user ? (
              <Link href={DASHBOARD_BY_ROLE[user.role]} onClick={() => setOpen(false)}>
                <Button className="w-full rounded-full">My dashboard</Button>
              </Link>
            ) : (
              <>
                <Link href="/login" onClick={() => setOpen(false)}>
                  <Button variant="outline" className="w-full rounded-full border-[#8EB69B]/30 bg-[#0B2B26]/60 text-cream hover:bg-[#163832]">
                    Login
                  </Button>
                </Link>
                <Link href="/register" onClick={() => setOpen(false)} className="mt-2">
                  <Button className="w-full rounded-full">Book a Service</Button>
                </Link>
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
      <nav aria-label="Main navigation">
        <PillNav
          logo="/brand/logo-mark-dark.png"
          logoAlt="KAAMORA"
          items={LINKS}
          activeHref={pathname}
          itemStyle="pill"
          hoverEffect="fill"
          indicator="dot"
          rightSlot={rightSlot}
        />
      </nav>
    </header>
  );
}
