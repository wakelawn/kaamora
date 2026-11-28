'use client';

import { useEffect, useRef, type CSSProperties } from 'react';

export interface ParticleTextProps {
  text: string;
  particleSize?: number;
  density?: number;
  color?: string;
  highlightColor?: string;
  highlightMode?: 'motion' | 'distance' | 'none';
  shape?: 'circle' | 'square';
  intro?: 'gather' | 'none';
  scatter?: number;
  gatherDuration?: number;
  stagger?: number;
  clickBurst?: boolean;
  burstStrength?: number;
  pointerRepel?: number;
  repelRadius?: number;
  idleDrift?: number;
  trigger?: 'hover' | 'always';
  fontSize?: string | number;
  fontWeight?: string | number;
  fontFamily?: string;
  glow?: boolean;
  className?: string;
  style?: CSSProperties;
}

type Particle = {
  ox: number;
  oy: number;
  x: number;
  y: number;
  sx: number;
  sy: number;
  vx: number;
  vy: number;
  delay: number;
  phase: number;
};

function parseColorRgb(value: string): [number, number, number] {
  const probe = document.createElement('canvas').getContext('2d');
  if (!probe) return [218, 241, 222];
  probe.fillStyle = '#daf1de';
  probe.fillStyle = value;
  const computed = probe.fillStyle;
  if (computed.startsWith('#')) {
    const hex = computed.slice(1);
    const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex;
    return [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16),
    ];
  }
  const m = computed.match(/\d+/g);
  if (m && m.length >= 3) return [Number(m[0]), Number(m[1]), Number(m[2])];
  return [218, 241, 222];
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export default function ParticleText({
  text,
  particleSize = 2,
  density = 4,
  color = 'currentColor',
  highlightColor = '#8EB69B',
  highlightMode = 'motion',
  shape = 'circle',
  intro = 'gather',
  scatter = 180,
  gatherDuration = 1600,
  stagger = 420,
  clickBurst = true,
  burstStrength = 1,
  pointerRepel = 40,
  repelRadius = 120,
  idleDrift = 0.7,
  trigger = 'hover',
  fontSize = 'clamp(2.5rem, 7vw, 4.75rem)',
  fontWeight = 800,
  fontFamily = 'inherit',
  glow = true,
  className = '',
  style,
}: ParticleTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef({
    text,
    particleSize,
    density,
    color,
    highlightColor,
    highlightMode,
    shape,
    intro,
    scatter,
    gatherDuration,
    stagger,
    clickBurst,
    burstStrength,
    pointerRepel,
    repelRadius,
    idleDrift,
    trigger,
    fontSize,
    fontWeight,
    fontFamily,
    glow,
  });

  useEffect(() => {
    propsRef.current = {
      text,
      particleSize,
      density,
      color,
      highlightColor,
      highlightMode,
      shape,
      intro,
      scatter,
      gatherDuration,
      stagger,
      clickBurst,
      burstStrength,
      pointerRepel,
      repelRadius,
      idleDrift,
      trigger,
      fontSize,
      fontWeight,
      fontFamily,
      glow,
    };
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!container || !canvas || !ctx) return undefined;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let width = 1;
    let height = 1;
    let dpr = 1;
    let particles: Particle[] = [];
    let raf = 0;
    let visible = true;
    let startTime = performance.now();
    let baseRgb: [number, number, number] = [218, 241, 222];
    let hiRgb: [number, number, number] = [142, 182, 155];
    const pointer = { x: -9999, y: -9999, inside: false };

    const resolveFontPx = (): number => {
      const probe = document.createElement('span');
      probe.style.position = 'absolute';
      probe.style.visibility = 'hidden';
      probe.style.fontSize = typeof propsRef.current.fontSize === 'number'
        ? `${propsRef.current.fontSize}px`
        : propsRef.current.fontSize;
      container.appendChild(probe);
      const px = parseFloat(getComputedStyle(probe).fontSize) || 56;
      container.removeChild(probe);
      return px;
    };

    const sampleParticles = () => {
      const p = propsRef.current;
      const cs = getComputedStyle(container);
      const resolvedColor = p.color === 'currentColor' ? cs.color : p.color;
      baseRgb = parseColorRgb(resolvedColor);
      hiRgb = parseColorRgb(p.highlightColor);

      const resolvedFamily = p.fontFamily === 'inherit' ? cs.fontFamily : p.fontFamily;
      const fontPx = resolveFontPx();

      const off = document.createElement('canvas');
      off.width = Math.max(1, Math.floor(width));
      off.height = Math.max(1, Math.floor(height));
      const octx = off.getContext('2d');
      if (!octx) return;

      octx.clearRect(0, 0, off.width, off.height);
      octx.font = `${p.fontWeight} ${fontPx}px ${resolvedFamily}`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.fillStyle = '#ffffff';

      const lines = p.text.split('\n');
      const lineHeight = fontPx * 1.1;
      const totalH = lines.length * lineHeight;
      const startY = off.height / 2 - totalH / 2 + lineHeight / 2;
      lines.forEach((line, idx) => {
        octx.fillText(line, off.width / 2, startY + idx * lineHeight);
      });

      const img = octx.getImageData(0, 0, off.width, off.height).data;
      const step = Math.max(2, Math.round(p.density));
      const next: Particle[] = [];

      for (let y = 0; y < off.height; y += step) {
        for (let x = 0; x < off.width; x += step) {
          const alpha = img[(y * off.width + x) * 4 + 3];
          if (alpha > 110) {
            const angle = Math.random() * Math.PI * 2;
            const dist = (0.35 + Math.random() * 0.65) * p.scatter;
            const sx = p.intro === 'gather' && !reduced ? x + Math.cos(angle) * dist : x;
            const sy = p.intro === 'gather' && !reduced ? y + Math.sin(angle) * dist : y;
            next.push({
              ox: x,
              oy: y,
              x: sx,
              y: sy,
              sx,
              sy,
              vx: 0,
              vy: 0,
              delay: Math.random() * p.stagger,
              phase: Math.random() * Math.PI * 2,
            });
          }
        }
      }
      particles = next;
      startTime = performance.now();
    };

    const resize = () => {
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      sampleParticles();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.inside =
        pointer.x >= 0 && pointer.x <= rect.width && pointer.y >= 0 && pointer.y <= rect.height;
    };

    const onPointerLeave = () => {
      pointer.inside = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      const p = propsRef.current;
      if (!p.clickBurst || reduced) return;
      const rect = container.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      if (cx < 0 || cx > rect.width || cy < 0 || cy > rect.height) return;
      const radius = p.repelRadius * 1.5;
      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        const dx = pt.x - cx;
        const dy = pt.y - cy;
        const d = Math.hypot(dx, dy);
        if (d < radius && d > 0.01) {
          const force = ((radius - d) / radius) * 18 * p.burstStrength;
          pt.vx += (dx / d) * force;
          pt.vy += (dy / d) * force;
        }
      }
    };

    const draw = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const p = propsRef.current;
      const elapsed = now - startTime;
      const tSec = now * 0.001;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const activeRepel = !reduced && (p.trigger === 'always' || pointer.inside);
      const radiusSq = p.repelRadius * p.repelRadius;

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        let targetX = pt.ox;
        let targetY = pt.oy;

        if (!reduced && p.idleDrift > 0) {
          targetX += Math.sin(tSec * 1.4 + pt.phase) * p.idleDrift;
          targetY += Math.cos(tSec * 1.2 + pt.phase * 1.3) * p.idleDrift;
        }

        if (p.intro === 'gather' && !reduced && elapsed < pt.delay + p.gatherDuration) {
          const prog = Math.max(0, Math.min(1, (elapsed - pt.delay) / Math.max(1, p.gatherDuration)));
          const e = easeOutCubic(prog);
          pt.x = pt.sx + (targetX - pt.sx) * e;
          pt.y = pt.sy + (targetY - pt.sy) * e;
        } else {
          if (activeRepel) {
            const dx = pt.x - pointer.x;
            const dy = pt.y - pointer.y;
            const dSq = dx * dx + dy * dy;
            if (dSq < radiusSq && dSq > 0.01) {
              const d = Math.sqrt(dSq);
              const f = ((p.repelRadius - d) / p.repelRadius) * (p.pointerRepel * 0.14);
              pt.vx += (dx / d) * f;
              pt.vy += (dy / d) * f;
            }
          }
          pt.vx += (targetX - pt.x) * 0.12;
          pt.vy += (targetY - pt.y) * 0.12;
          pt.vx *= 0.82;
          pt.vy *= 0.82;
          pt.x += pt.vx;
          pt.y += pt.vy;
        }

        let mixAmt = 0;
        if (p.highlightMode === 'motion') {
          const speed = Math.hypot(pt.vx, pt.vy) + Math.hypot(pt.x - pt.ox, pt.y - pt.oy) * 0.05;
          mixAmt = Math.min(1, speed / 6);
        } else if (p.highlightMode === 'distance' && pointer.inside) {
          const d = Math.hypot(pt.x - pointer.x, pt.y - pointer.y);
          mixAmt = Math.max(0, 1 - d / p.repelRadius);
        }

        const r = Math.round(baseRgb[0] + (hiRgb[0] - baseRgb[0]) * mixAmt);
        const g = Math.round(baseRgb[1] + (hiRgb[1] - baseRgb[1]) * mixAmt);
        const b = Math.round(baseRgb[2] + (hiRgb[2] - baseRgb[2]) * mixAmt);
        ctx.fillStyle = `rgb(${r},${g},${b})`;

        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, p.particleSize * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(
            pt.x - p.particleSize * 0.5,
            pt.y - p.particleSize * 0.5,
            p.particleSize,
            p.particleSize
          );
        }
      }

      if (!reduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    const wake = () => {
      if (!raf && visible && !document.hidden) {
        raf = requestAnimationFrame(draw);
      }
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) wake();
    });
    io.observe(container);
    const onVis = () => {
      if (!document.hidden && visible) wake();
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('visibilitychange', onVis);

    resize();
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [text, fontSize, fontWeight, fontFamily, density]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full select-none ${className}`}
      style={style}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={glow ? { filter: `drop-shadow(0 0 8px ${highlightColor}66)` } : undefined}
        aria-hidden="true"
      />
      <span className="sr-only">{text.replace(/\n/g, ' ')}</span>
    </div>
  );
}
