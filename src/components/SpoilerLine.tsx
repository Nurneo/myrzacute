import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface SpoilerLineProps {
  children: React.ReactNode;
  revealed: boolean;
  onReveal: () => void;
  className?: string;
  revealLabel?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  rot: number;
  vRot: number;
  kind: 'dot' | 'pixel' | 'sparkle';
  isWhite: boolean;
  // Burst state
  bvx: number;
  bvy: number;
}

const CANVAS_BLEED = 18; // px overflow outside box so burst particles fly out cleanly

function parseRgb(colorStr: string): string {
  const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (match) {
    return `rgb(${match[1]}, ${match[2]}, ${match[3]})`;
  }
  return 'rgb(255, 255, 255)';
}

export const SpoilerLine: React.FC<SpoilerLineProps> = ({
  children,
  revealed,
  onReveal,
  className,
  revealLabel = 'Tap to reveal hidden line',
}) => {
  const containerRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvasVisible, setCanvasVisible] = useState(!revealed);
  const dispersingRef = useRef(false);
  const tapOriginRef = useRef<{ x: number; y: number } | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    if (!revealed) {
      dispersingRef.current = false;
      tapOriginRef.current = null;
      setCanvasVisible(true);
    } else {
      dispersingRef.current = true;
      const timer = setTimeout(() => {
        setCanvasVisible(false);
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [revealed]);

  useEffect(() => {
    if (!canvasVisible) return;

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let animationFrameId = 0;
    let particles: Particle[] = [];
    let boxW = 0;
    let boxH = 0;
    let canvasW = 0;
    let canvasH = 0;
    let inViewport = true;
    let isTabVisible = !document.hidden;

    const createParticles = (w: number, h: number): Particle[] => {
      const area = Math.max(w * h, 1);
      // Higher density so text is richly veiled like Telegram's spoiler cloud
      const count = Math.min(260, Math.max(95, Math.floor(area / 32)));
      return Array.from({ length: count }, (_, idx) => {
        const roll = idx % 10;
        const kind: Particle['kind'] =
          roll === 0 ? 'sparkle' : roll <= 4 ? 'dot' : 'pixel';
        return {
          x: CANVAS_BLEED + Math.random() * w,
          y: CANVAS_BLEED + Math.random() * h,
          vx: (Math.random() - 0.5) * 0.35,
          vy: 0.1 + Math.random() * 0.32,
          size: kind === 'sparkle' ? 3.2 + Math.random() * 2.2 : 1.3 + Math.random() * 2.0,
          alpha: 0.45 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          speed: 0.045 + Math.random() * 0.08,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.06,
          kind,
          isWhite: Math.random() > 0.32,
          bvx: 0,
          bvy: 0,
        };
      });
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      boxW = Math.max(1, Math.floor(rect.width));
      boxH = Math.max(1, Math.floor(rect.height));
      canvasW = boxW + CANVAS_BLEED * 2;
      canvasH = boxH + CANVAS_BLEED * 2;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(canvasW * dpr);
      canvas.height = Math.floor(canvasH * dpr);
      canvas.style.width = `${canvasW}px`;
      canvas.style.height = `${canvasH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (particles.length === 0 || !dispersingRef.current) {
        particles = createParticles(boxW, boxH);
      }
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const fgFill = parseRgb(getComputedStyle(container).color);
    let burstInitialized = false;
    let disperseTick = 0;
    let time = 0;
    let lastNow = performance.now();

    const drawParticle = (p: Particle) => {
      if (p.kind === 'sparkle') {
        const s = p.size;
        ctx.fillRect(p.x - s * 0.5, p.y - 0.5, s, 1);
        ctx.fillRect(p.x - 0.5, p.y - s * 0.5, 1, s);
      } else if (p.kind === 'dot') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.52, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    };

    const initBurstVelocities = (originX: number, originY: number) => {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = p.x - originX;
        const dy = p.y - originY;
        const dist = Math.hypot(dx, dy) || 1;
        const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.65;
        const speed = 1.6 + Math.random() * 2.8 + Math.max(0, 1 - dist / (boxW * 0.7)) * 1.4;
        p.bvx = Math.cos(angle) * speed;
        p.bvy = Math.sin(angle) * speed - 0.4;
      }
    };

    const render = (now: number) => {
      if (!prefersReducedMotion && (!inViewport || !isTabVisible)) return;

      const dt = Math.min(32, Math.max(0, now - lastNow)) / 16.667;
      lastNow = now;
      time += 0.016 * dt;

      ctx.clearRect(0, 0, canvasW, canvasH);

      const isDispersing = dispersingRef.current;
      const origin = tapOriginRef.current || {
        x: CANVAS_BLEED + boxW / 2,
        y: CANVAS_BLEED + boxH / 2,
      };

      if (isDispersing) {
        if (!burstInitialized) {
          initBurstVelocities(origin.x, origin.y);
          burstInitialized = true;
        }
        disperseTick += dt;
      }

      const fadeMultiplier = isDispersing ? Math.max(0, 1 - disperseTick / 34) : 1;
      const ptr = pointerRef.current;

      if (!prefersReducedMotion) {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (isDispersing) {
            p.x += p.bvx * dt;
            p.y += p.bvy * dt;
            p.bvx *= 0.96;
            p.bvy = p.bvy * 0.96 + 0.04 * dt; // subtle gravity pull as snow disperses
            p.phase += p.speed * 1.6 * dt;
          } else {
            // Subtle interactive swirl when pointer hovers/slides near hidden line
            if (ptr.active) {
              const dx = p.x - ptr.x;
              const dy = p.y - ptr.y;
              const distSq = dx * dx + dy * dy;
              if (distSq > 1 && distSq < 1800) {
                const dist = Math.sqrt(distSq);
                const push = (1 - dist / 42) * 0.65 * dt;
                p.x += (dx / dist) * push;
                p.y += (dy / dist) * push;
              }
            }

            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.phase += p.speed * dt;

            if (p.y > CANVAS_BLEED + boxH + 2) {
              p.y = CANVAS_BLEED - 2;
              p.x = CANVAS_BLEED + Math.random() * boxW;
            }
            if (p.x < CANVAS_BLEED - 2) p.x = CANVAS_BLEED + boxW + 2;
            if (p.x > CANVAS_BLEED + boxW + 2) p.x = CANVAS_BLEED - 2;
          }
        }
      }

      // Draw batched pass 1 (snow-white) & pass 2 (theme foreground)
      for (let pass = 0; pass < 2; pass++) {
        const wantWhite = pass === 0;
        ctx.fillStyle = wantWhite ? '#ffffff' : fgFill;

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.isWhite !== wantWhite) continue;

          // Telegram-style diagonal shimmer wave + individual twinkle
          const wave = prefersReducedMotion
            ? 0.85
            : 0.65 + 0.35 * Math.sin(p.x * 0.045 + p.y * 0.045 - time * 3.8);
          const twinkle = prefersReducedMotion ? 0.9 : 0.48 + 0.52 * Math.sin(p.phase);

          // Soft edge feathering so the cloud doesn't look like a sharp box
          let edgeFade = 1;
          if (!isDispersing) {
            const relX = (p.x - CANVAS_BLEED) / Math.max(boxW, 1);
            const relY = (p.y - CANVAS_BLEED) / Math.max(boxH, 1);
            const edgeX = Math.min(relX, 1 - relX);
            const edgeY = Math.min(relY, 1 - relY);
            edgeFade = Math.min(1, Math.max(0.25, Math.min(edgeX * 14, edgeY * 8)));
          }

          let hoverBoost = 1;
          if (!isDispersing && ptr.active) {
            const d = Math.hypot(p.x - ptr.x, p.y - ptr.y);
            if (d < 46) hoverBoost = 1 + (1 - d / 46) * 0.55;
          }

          const alpha = p.alpha * twinkle * wave * edgeFade * hoverBoost * fadeMultiplier;
          if (alpha <= 0.02) continue;

          ctx.globalAlpha = alpha > 1 ? 1 : alpha;
          drawParticle(p);
        }
      }

      ctx.globalAlpha = 1;

      if (!prefersReducedMotion && (!isDispersing || fadeMultiplier > 0)) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    const scheduleRender = () => {
      cancelAnimationFrame(animationFrameId);
      if (!prefersReducedMotion && inViewport && isTabVisible) {
        lastNow = performance.now();
        animationFrameId = requestAnimationFrame(render);
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        inViewport = entries[0]?.isIntersecting ?? true;
        scheduleRender();
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(container);

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      scheduleRender();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    render(performance.now());

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [canvasVisible]);

  const updatePointer = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = {
      x: clientX - rect.left + CANVAS_BLEED,
      y: clientY - rect.top + CANVAS_BLEED,
      active: true,
    };
  };

  const handleClick = (e: React.MouseEvent<HTMLSpanElement>) => {
    if (revealed) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      tapOriginRef.current = {
        x: e.clientX - rect.left + CANVAS_BLEED,
        y: e.clientY - rect.top + CANVAS_BLEED,
      };
    }
    pointerRef.current.active = false;
    onReveal();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLSpanElement>) => {
    if (revealed) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onReveal();
    }
  };

  return (
    <span
      ref={containerRef}
      role={revealed ? undefined : 'button'}
      tabIndex={revealed ? undefined : 0}
      aria-label={revealed ? undefined : revealLabel}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onPointerMove={(e) => {
        if (!revealed) updatePointer(e.clientX, e.clientY);
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      className={cn(
        'relative inline-block max-w-full rounded-xl px-2 py-0.5 mt-1 align-baseline transition-colors duration-500 ease-out',
        !revealed
          ? 'cursor-pointer select-none bg-primary/15 shadow-[inset_0_0_16px_rgba(255,255,255,0.10)] hover:bg-primary/20 active:scale-[0.985]'
          : 'bg-transparent shadow-none',
        className
      )}
    >
      <span
        style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
        className={cn(
          'inline-block transition-all duration-500',
          !revealed ? 'blur-[9px] opacity-15 scale-[0.985] select-none' : 'blur-0 opacity-100 scale-100'
        )}
      >
        {children}
      </span>

      {canvasVisible && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{
            left: `-${CANVAS_BLEED}px`,
            top: `-${CANVAS_BLEED}px`,
          }}
          className="pointer-events-none absolute"
        />
      )}
    </span>
  );
};

export default SpoilerLine;
