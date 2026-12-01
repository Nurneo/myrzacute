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
  isWhite: boolean;
  isCross: boolean;
}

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

  useEffect(() => {
    if (!revealed) {
      dispersingRef.current = false;
      tapOriginRef.current = null;
      setCanvasVisible(true);
    } else {
      dispersingRef.current = true;
      const timer = setTimeout(() => {
        setCanvasVisible(false);
      }, 500);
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
    let width = 0;
    let height = 0;
    let inViewport = true;
    let isTabVisible = !document.hidden;

    const createParticles = (w: number, h: number): Particle[] => {
      const area = Math.max(w * h, 1);
      const count = Math.min(200, Math.max(65, Math.floor(area / 50)));
      return Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25,
        vy: 0.12 + Math.random() * 0.35,
        size: 1.4 + Math.random() * 1.9,
        alpha: 0.35 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        speed: 0.03 + Math.random() * 0.06,
        isWhite: Math.random() > 0.35,
        isCross: Math.random() > 0.88,
      }));
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (particles.length === 0 || !dispersingRef.current) {
        particles = createParticles(width, height);
      }
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const fgFill = parseRgb(getComputedStyle(container).color);
    let disperseTick = 0;

    const drawParticle = (p: Particle) => {
      if (p.isCross && p.size > 2.2) {
        const s = p.size;
        ctx.fillRect(p.x - s * 0.5, p.y - 0.5, s, 1);
        ctx.fillRect(p.x - 0.5, p.y - s * 0.5, 1, s);
      } else {
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
    };

    const render = () => {
      if (!prefersReducedMotion && (!inViewport || !isTabVisible)) return;

      ctx.clearRect(0, 0, width, height);

      const isDispersing = dispersingRef.current;
      if (isDispersing) {
        disperseTick++;
      }

      const fadeMultiplier = isDispersing ? Math.max(0, 1 - disperseTick / 26) : 1;
      const origin = tapOriginRef.current || { x: width / 2, y: height / 2 };

      if (!prefersReducedMotion) {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (isDispersing) {
            const dx = p.x - origin.x;
            const dy = p.y - origin.y;
            const dist = Math.hypot(dx, dy) || 1;
            const push = 1.4 + Math.random() * 1.5;
            p.x += (dx / dist) * push + p.vx * 2;
            p.y += (dy / dist) * push + p.vy * 2;
          } else {
            p.x += p.vx;
            p.y += p.vy;
            p.phase += p.speed;

            if (p.y > height + 3) {
              p.y = -3;
              p.x = Math.random() * width;
            }
            if (p.x < -3) p.x = width + 3;
            if (p.x > width + 3) p.x = -3;
          }
        }
      }

      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!p.isWhite) continue;
        const twinkle = prefersReducedMotion ? 0.85 : 0.45 + 0.55 * Math.sin(p.phase);
        const alpha = p.alpha * twinkle * fadeMultiplier;
        if (alpha <= 0.02) continue;
        ctx.globalAlpha = alpha > 1 ? 1 : alpha;
        drawParticle(p);
      }

      ctx.fillStyle = fgFill;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.isWhite) continue;
        const twinkle = prefersReducedMotion ? 0.85 : 0.45 + 0.55 * Math.sin(p.phase);
        const alpha = p.alpha * twinkle * fadeMultiplier;
        if (alpha <= 0.02) continue;
        ctx.globalAlpha = alpha > 1 ? 1 : alpha;
        drawParticle(p);
      }

      ctx.globalAlpha = 1;

      if (!prefersReducedMotion && (!isDispersing || fadeMultiplier > 0)) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    const scheduleRender = () => {
      cancelAnimationFrame(animationFrameId);
      if (!prefersReducedMotion && inViewport && isTabVisible) {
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

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [canvasVisible]);

  const handleClick = (e: React.MouseEvent<HTMLSpanElement>) => {
    if (revealed) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      tapOriginRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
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
      className={cn(
        'relative inline-block max-w-full rounded-xl transition-all duration-500 ease-out align-baseline',
        !revealed
          ? 'px-2.5 py-1 mt-1 cursor-pointer select-none bg-primary/15 border border-primary/25 hover:bg-primary/20 active:scale-[0.98]'
          : 'px-0 py-0 mt-0.5 bg-transparent border border-transparent',
        className
      )}
    >
      <span
        className={cn(
          'transition-all duration-500 ease-out inline',
          !revealed ? 'blur-[6px] opacity-35 select-none' : 'blur-0 opacity-100'
        )}
      >
        {children}
      </span>

      {canvasVisible && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full rounded-xl"
        />
      )}
    </span>
  );
};

export default SpoilerLine;
