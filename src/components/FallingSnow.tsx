import React, { useEffect, useRef } from 'react';

interface Flake {
  x: number;
  y: number;
  vy: number;
  vx: number;
  size: number;
  alpha: number;
  phase: number;
  swayFreq: number;
  swayAmp: number;
  rot: number;
  vRot: number;
  isCrystal: boolean;
}

function createDotSprite(): HTMLCanvasElement {
  const size = 24;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const r = size / 2;
    const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  return c;
}

function createCrystalSprite(): HTMLCanvasElement {
  const size = 36;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const mid = size / 2;
    ctx.translate(mid, mid);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(0, 13);
      ctx.moveTo(-4, -9);
      ctx.lineTo(0, -5);
      ctx.lineTo(4, -9);
      ctx.moveTo(-4, 9);
      ctx.lineTo(0, 5);
      ctx.lineTo(4, 9);
      ctx.stroke();
      ctx.restore();
    }
  }
  return c;
}

const FallingSnow: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const dotSprite = createDotSprite();
    const crystalSprite = createCrystalSprite();

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const flakeCount = width < 640 ? 28 : 36;
    const flakes: Flake[] = Array.from({ length: flakeCount }, (_, i) => {
      const isCrystal = i % 5 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vy: isCrystal ? 0.45 + Math.random() * 0.45 : 0.5 + Math.random() * 0.75,
        vx: (Math.random() - 0.5) * 0.2,
        size: isCrystal ? 14 + Math.random() * 10 : 6 + Math.random() * 8,
        alpha: isCrystal ? 0.5 + Math.random() * 0.35 : 0.45 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        swayFreq: 0.012 + Math.random() * 0.016,
        swayAmp: 0.25 + Math.random() * 0.45,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() > 0.5 ? 1 : -1) * (0.005 + Math.random() * 0.012),
        isCrystal,
      };
    });

    let rafId = 0;
    let lastTime = performance.now();
    let isVisible = !document.hidden;

    const tick = (now: number) => {
      if (!isVisible) return;

      const dt = Math.min(32, now - lastTime) / 16.667;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += f.swayFreq * dt;
        f.x += (f.vx + Math.sin(f.phase) * f.swayAmp) * dt;
        f.y += f.vy * dt;

        if (f.y > height + 24) {
          f.y = -24;
          f.x = Math.random() * width;
        }
        if (f.x > width + 24) f.x = -24;
        if (f.x < -24) f.x = width + 24;

        ctx.globalAlpha = f.alpha;
        if (f.isCrystal) {
          f.rot += f.vRot * dt;
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.drawImage(crystalSprite, -f.size * 0.5, -f.size * 0.5, f.size, f.size);
          ctx.restore();
        } else {
          ctx.drawImage(dotSprite, f.x - f.size * 0.5, f.y - f.size * 0.5, f.size, f.size);
        }
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      isVisible = !document.hidden;
      cancelAnimationFrame(rafId);
      if (isVisible) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    if (isVisible) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[3] select-none motion-reduce:hidden"
    />
  );
};

export default FallingSnow;
