'use client';

import {
  useEffect,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

export interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  theme?: 'dark' | 'light';
  spotlightColor?: string;
  intensity?: number;
  spotlightSize?: number;
  softness?: number;
  shape?: 'circle' | 'ellipse';
  borderGlow?: number;
  proximity?: number;
  smoothing?: number;
  grain?: number;
  ambient?: boolean;
  flare?: boolean;
  className?: string;
  style?: CSSProperties;
}

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return '142, 182, 155';
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export default function SpotlightCard({
  children,
  theme = 'dark',
  spotlightColor = '#8EB69B',
  intensity = 0.15,
  spotlightSize = 240,
  softness = 0.7,
  shape = 'circle',
  borderGlow = 0.6,
  proximity = 80,
  smoothing = 0.3,
  grain = 0,
  ambient = false,
  flare = true,
  className,
  style,
  ...rest
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const flareRef = useRef<HTMLDivElement>(null);
  const borderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return undefined;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced) return undefined;

    // Buttery smooth damping factor (higher smoothing = silkier lag)
    const lerpFactor = Math.max(0.06, Math.min(0.4, 0.28 - smoothing * 0.25));
    const target = { x: 0, y: 0, active: false };
    const current = { x: 0, y: 0 };
    let raf = 0;

    const setOpacity = (isActive: boolean) => {
      if (spotRef.current) {
        spotRef.current.style.opacity = isActive || ambient ? '1' : '0';
      }
      if (flareRef.current) {
        flareRef.current.style.opacity = isActive ? '1' : '0';
      }
      if (borderRef.current) {
        borderRef.current.style.opacity = isActive ? String(borderGlow) : '0';
      }
    };

    const tick = () => {
      raf = 0;
      const dx = target.x - current.x;
      const dy = target.y - current.y;
      current.x += dx * lerpFactor;
      current.y += dy * lerpFactor;

      el.style.setProperty('--torch-x', `${current.x.toFixed(1)}px`);
      el.style.setProperty('--torch-y', `${current.y.toFixed(1)}px`);

      if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) {
        raf = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const near =
        e.clientX >= rect.left - proximity &&
        e.clientX <= rect.right + proximity &&
        e.clientY >= rect.top - proximity &&
        e.clientY <= rect.bottom + proximity;

      if (near) {
        const nextX = e.clientX - rect.left;
        const nextY = e.clientY - rect.top;
        if (!target.active) {
          current.x = nextX;
          current.y = nextY;
          el.style.setProperty('--torch-x', `${nextX.toFixed(1)}px`);
          el.style.setProperty('--torch-y', `${nextY.toFixed(1)}px`);
          target.active = true;
          setOpacity(true);
        }
        target.x = nextX;
        target.y = nextY;
        wake();
      } else if (target.active) {
        target.active = false;
        setOpacity(false);
      }
    };

    const onLeave = () => {
      if (target.active) {
        target.active = false;
        setOpacity(false);
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [proximity, smoothing, borderGlow, ambient]);

  const rgb = hexToRgb(spotlightColor);
  const fadeStop = Math.round(Math.max(45, Math.min(95, 52 + softness * 35)));
  const shapeExpr = shape === 'ellipse' ? 'ellipse' : 'circle';

  return (
    <div
      ref={cardRef}
      style={
        {
          '--torch-x': '50%',
          '--torch-y': '50%',
          ...style,
        } as CSSProperties
      }
      className={cn(
        'relative overflow-hidden rounded-2xl border transition-colors duration-200',
        theme === 'dark'
          ? 'border-[#8EB69B]/20 bg-[#0B2B26]/58 text-[#DAF1DE] shadow-[0_8px_32px_rgba(3,19,20,0.42),inset_0_1px_0_rgba(218,241,222,0.10)] backdrop-blur-xl'
          : 'border-[#163832]/15 bg-white/80 text-[#031314] backdrop-blur-xl',
        className
      )}
      {...rest}
    >
      {/* Main radial torch spotlight */}
      <div
        ref={spotRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-opacity duration-500 ease-out"
        style={{
          opacity: ambient ? 1 : 0,
          background: `radial-gradient(${spotlightSize}px ${shapeExpr} at var(--torch-x) var(--torch-y), rgba(${rgb}, ${intensity}), transparent ${fadeStop}%)`,
        }}
      />

      {/* Specular torch flare */}
      {flare && (
        <div
          ref={flareRef}
          aria-hidden
          className="pointer-events-none absolute inset-0 transition-opacity duration-500 ease-out"
          style={{
            opacity: 0,
            background: `radial-gradient(${Math.round(spotlightSize * 0.42)}px ${shapeExpr} at var(--torch-x) var(--torch-y), rgba(${rgb}, ${Math.min(0.28, intensity * 1.35)}), transparent 68%)`,
          }}
        />
      )}

      {/* Smooth torch border glow */}
      {borderGlow > 0 && (
        <div
          ref={borderRef}
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-500 ease-out"
          style={{
            opacity: 0,
            padding: '1px',
            background: `radial-gradient(${Math.round(spotlightSize * 0.85)}px ${shapeExpr} at var(--torch-x) var(--torch-y), rgba(${rgb}, 0.78), transparent 72%)`,
            WebkitMask:
              'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          }}
        />
      )}

      {/* Optional subtle grain */}
      {grain > 0 && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 mix-blend-overlay"
          style={{ opacity: Math.min(0.4, grain) }}
        />
      )}

      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
