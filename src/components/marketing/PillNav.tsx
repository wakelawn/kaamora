'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export type PillNavItem = {
  label: string;
  href: string;
};

export interface PillNavProps {
  logo: string;
  logoAlt?: string;
  items: PillNavItem[];
  activeHref?: string;
  itemStyle?: 'pill' | 'underline';
  hoverEffect?: 'fill' | 'glow' | 'none';
  indicator?: 'dot' | 'line' | 'none';
  rightSlot?: ReactNode;
  className?: string;
}

export default function PillNav({
  logo,
  logoAlt = 'KAAMORA',
  items,
  activeHref = '/',
  itemStyle = 'pill',
  hoverEffect = 'fill',
  indicator = 'dot',
  rightSlot,
  className,
}: PillNavProps) {
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);

  return (
    <div
      className={cn(
        'mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 rounded-full border border-[#8EB69B]/22 bg-[#0B2B26]/65 px-2.5 shadow-[0_8px_32px_rgba(3,19,20,0.48),inset_0_1px_0_rgba(218,241,222,0.12)] backdrop-blur-2xl sm:px-3.5',
        className
      )}
    >
      {/* Adjusted logo lockup */}
      <Link
        href="/"
        aria-label={`${logoAlt} home`}
        className="group flex shrink-0 items-center gap-2.5 rounded-full py-1 pl-1 pr-2.5 transition-colors hover:bg-[#163832]/70 focus-visible:outline-2"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#8EB69B]/25 bg-[#031314] p-1.5 shadow-inner transition-transform duration-200 group-hover:scale-105">
          <img
            src={logo}
            alt={logoAlt}
            width={24}
            height={24}
            className="h-full w-full object-contain"
          />
        </span>
        <span className="text-sm font-extrabold tracking-[0.1em] text-[#DAF1DE] sm:text-base">
          KAAM<span className="text-[#8EB69B]">ORA</span>
        </span>
      </Link>

      {/* Center pill items */}
      <ul
        className="hidden items-center gap-1 xl:flex"
        onMouseLeave={() => setHoveredHref(null)}
      >
        {items.map((item) => {
          const isActive = activeHref === item.href;
          const isHovered = hoveredHref === item.href;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onMouseEnter={() => setHoveredHref(item.href)}
                onFocus={() => setHoveredHref(item.href)}
                onBlur={() => setHoveredHref(null)}
                className={cn(
                  'relative inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-1.5 text-sm font-medium transition-all duration-200',
                  itemStyle === 'pill' ? 'rounded-full' : 'rounded-md',
                  isActive
                    ? 'bg-[#163832] text-[#DAF1DE] shadow-[inset_0_1px_0_rgba(218,241,222,0.12)]'
                    : 'text-[#DAF1DE]/75 hover:text-[#DAF1DE]',
                  !isActive && hoverEffect === 'fill' && isHovered && 'bg-[#163832]/75',
                  !isActive && hoverEffect === 'glow' && isHovered && 'bg-[#8EB69B]/15 text-[#DAF1DE]'
                )}
              >
                {indicator === 'dot' && (
                  <span
                    aria-hidden
                    className={cn(
                      'h-1.5 w-1.5 rounded-full transition-all duration-200',
                      isActive
                        ? 'scale-100 bg-[#8EB69B]'
                        : isHovered
                          ? 'scale-75 bg-[#8EB69B]/60'
                          : 'scale-0 bg-transparent'
                    )}
                  />
                )}
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Right actions */}
      {rightSlot && <div className="flex shrink-0 items-center gap-2">{rightSlot}</div>}
    </div>
  );
}
