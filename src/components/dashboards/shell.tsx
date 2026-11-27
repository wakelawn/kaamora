"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LogOut, Menu, Bell, ExternalLink, LayoutDashboard, Compass, Sparkles, Zap, CalendarCheck2, Users2,
  Heart, Wallet, LifeBuoy, Settings, Briefcase, FolderOpen, Siren, Network, FileText, Coins,
  CalendarRange, IdCard, Star, Cog, Users, Wrench, ShieldCheck, ListChecks, BarChart3, CreditCard,
  Scale, MapPinned, type LucideIcon,
} from "lucide-react";
import { KaamoraMark } from "@/components/layout/logo";
import { NotificationsPanel } from "./notifications-panel";
import { cn } from "@/lib/utils";

// Icon-name → component map (client-only; configs arrive from the server as strings)
const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard, Compass, Sparkles, Zap, CalendarCheck2, Users2, Heart, Wallet, LifeBuoy, Settings,
  Briefcase, FolderOpen, Siren, Network, FileText, Coins, CalendarRange, IdCard, Star, Cog,
  Users, Wrench, ShieldCheck, ListChecks, BarChart3, CreditCard, Scale, MapPinned,
};

function Icon({ name, className }: { name: string; className?: string }) {
  const Cmp = ICONS[name] ?? LayoutDashboard;
  return <Cmp className={className} aria-hidden />;
}

export type ShellUser = { name: string; email: string; role: string; unread: number };
export type NavItemConfig = { href: string; label: string; icon: string };

export function DashboardShell({
  items,
  user,
  title,
  subtitle,
  children,
  bottomNav,
}: {
  items: NavItemConfig[];
  user: ShellUser;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  bottomNav?: NavItemConfig[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  const isActive = (href: string) =>
    href === pathname.replace(/\/$/, "") || (href !== "/customer" && pathname.startsWith(`${href}/`));

  const sidebar = (
    <div className="flex h-full flex-col bg-card text-cream">
      <div className="flex items-center gap-3 px-5 py-5">
        <KaamoraMark size={36} variant="dark" />
        <div>
          <p className="text-sm font-extrabold tracking-[0.08em] text-cream">
            KAAM<span className="text-lime-brand">ORA</span>
          </p>
          <p className="text-[10px] font-semibold tracking-[0.12em] text-lime-soft">{title} Portal</p>
        </div>
      </div>
      <nav aria-label={`${title} navigation`} className="scroll-thin flex-1 overflow-y-auto px-3 pb-4">
        <ul className="space-y-0.5">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive(item.href)
                    ? "bg-olive-hover text-lime-soft font-semibold shadow-[inset_3px_0_0_0_#8EB69B]"
                    : "text-cream/75 hover:bg-olive-hover hover:text-cream"
                )}
              >
                <Icon name={item.icon} className={cn("h-4 w-4", isActive(item.href) ? "text-lime-brand" : "text-cream/55")} />
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="border-t border-olive-line px-5 py-4">
        <p className="truncate text-sm font-semibold text-cream">{user.name}</p>
        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        <button
          onClick={logout}
          disabled={loggingOut}
          className="mt-3 flex w-full items-center gap-2 rounded-lg border border-olive-line bg-olive-deep px-3 py-2 text-sm text-cream transition-colors hover:bg-olive-hover disabled:opacity-50"
        >
          <LogOut className="h-4 w-4" /> {loggingOut ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-olive-deep text-cream lg:grid lg:grid-cols-[248px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen border-r border-olive-line lg:block">{sidebar}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <button
            aria-label="Close menu"
            className="absolute inset-0 bg-olive-deep/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[min(18rem,80vw)] border-r border-olive-line bg-card shadow-2xl [animation:drawer-in_0.28s_ease-out]">
            {sidebar}
          </div>
        </div>
      )}

      <div className="flex min-h-screen flex-col">
        {/* Top bar */}
        <header className="glass-bar sticky top-0 z-40 flex items-center gap-3 px-4 py-3 text-cream sm:px-6">
          <button
            className="rounded-md border border-olive-line p-2 text-cream hover:bg-olive-hover lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold tracking-tight text-cream sm:text-lg">{subtitle ?? title}</h1>
          </div>
          <Link
            href="/"
            className="hidden items-center gap-1.5 rounded-md border border-olive-line bg-card px-3 py-1.5 text-xs font-medium text-cream transition-colors hover:border-lime-brand hover:bg-olive-hover sm:flex"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Public site
          </Link>
          <NotificationsPanel initialUnread={user.unread} />
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        {bottomNav && <div className="h-16 lg:hidden" />}
      </div>

      {/* Mobile bottom navigation (customer) */}
      {bottomNav && (
        <nav
          aria-label="Bottom navigation"
          className="glass-bar-dark fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <ul className="grid grid-cols-5">
            {bottomNav.map((item) => {
              const active = isActive(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex min-h-[56px] flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium",
                      active ? "text-lime-soft" : "text-cream/60"
                    )}
                  >
                    <Icon name={item.icon} className={cn("h-5 w-5", active && "text-lime-brand")} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
