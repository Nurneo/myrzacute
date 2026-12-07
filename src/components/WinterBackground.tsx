import React, { useEffect, useRef } from 'react';

interface FloatingShape {
  kind: 'heart' | 'crystal';
  baseX: number; // fraction of viewport width
  baseY: number; // fraction of viewport height
  ampX: number;  // fraction of viewport width
  ampY: number;  // fraction of viewport height
  freqX: number;
  freqY: number;
  phaseX: number;
  phaseY: number;
  sizeFrac: number;
  maxSize: number;
  rot: number;
  vRot: number;
  alpha: number;
}

interface SnowFlake {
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

function createHeartSprite(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const s = size / 100;
  ctx.scale(s, s);

  const traceHeart = () => {
    ctx.beginPath();
    ctx.moveTo(50, 88.5);
    ctx.bezierCurveTo(48.3, 88.5, 2, 54.6, 2, 34.5);
    ctx.bezierCurveTo(2, 18.2, 14.8, 5, 30.5, 5);
    ctx.bezierCurveTo(39.6, 5, 46.2, 10.3, 50, 14.8);
    ctx.bezierCurveTo(53.8, 10.3, 60.4, 5, 69.5, 5);
    ctx.bezierCurveTo(85.2, 5, 98, 18.2, 98, 34.5);
    ctx.bezierCurveTo(98, 54.6, 51.7, 88.5, 50, 88.5);
    ctx.closePath();
  };

  const grad = ctx.createLinearGradient(0, 0, 100, 100);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.05)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.14)');

  traceHeart();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Specular highlight arc
  ctx.beginPath();
  ctx.moveTo(16, 32);
  ctx.quadraticCurveTo(14, 18, 34, 12);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();

  return c;
}

function createGlassCrystalSprite(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const s = size / 100;
  ctx.scale(s, s);

  const hexPoints: [number, number][] = [
    [50, 4],
    [90, 27],
    [90, 73],
    [50, 96],
    [10, 73],
    [10, 27],
  ];

  ctx.beginPath();
  ctx.moveTo(hexPoints[0][0], hexPoints[0][1]);
  for (let i = 1; i < hexPoints.length; i++) {
    ctx.lineTo(hexPoints[i][0], hexPoints[i][1]);
  }
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, 0, 100, 100);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
  grad.addColorStop(0.5, 'rgba(224, 242, 254, 0.09)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.19)');

  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(50, 50);
    ctx.rotate((i * Math.PI) / 3);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.54)';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.lineTo(0, 36);
    ctx.moveTo(-8, -26);
    ctx.lineTo(0, -18);
    ctx.lineTo(8, -26);
    ctx.moveTo(-8, 26);
    ctx.lineTo(0, 18);
    ctx.lineTo(8, 26);
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(50, 50, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.fill();

  return c;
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

function createCrystalFlakeSprite(): HTMLCanvasElement {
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

const FLOATING_SHAPES_CONFIG: Omit<FloatingShape, 'rot'>[] = [
  // Glass hearts
  { kind: 'heart', baseX: 0.14, baseY: 0.25, ampX: 0.14, ampY: 0.12, freqX: 0.09, freqY: 0.07, phaseX: 0.2, phaseY: 1.1, sizeFrac: 0.62, maxSize: 250, vRot: 0.05, alpha: 0.95 },
  { kind: 'heart', baseX: 0.85, baseY: 0.60, ampX: 0.15, ampY: 0.14, freqX: 0.08, freqY: 0.10, phaseX: 2.1, phaseY: 0.5, sizeFrac: 0.45, maxSize: 185, vRot: -0.06, alpha: 0.9 },
  { kind: 'heart', baseX: 0.26, baseY: 0.78, ampX: 0.16, ampY: 0.12, freqX: 0.10, freqY: 0.08, phaseX: 4.0, phaseY: 2.6, sizeFrac: 0.34, maxSize: 135, vRot: 0.07, alpha: 0.85 },
  { kind: 'heart', baseX: 0.56, baseY: 0.36, ampX: 0.12, ampY: 0.15, freqX: 0.11, freqY: 0.09, phaseX: 1.3, phaseY: 3.8, sizeFrac: 0.25, maxSize: 102, vRot: 0.08, alpha: 0.8 },
  { kind: 'heart', baseX: 0.78, baseY: 0.12, ampX: 0.12, ampY: 0.10, freqX: 0.12, freqY: 0.11, phaseX: 3.4, phaseY: 0.9, sizeFrac: 0.17, maxSize: 66, vRot: -0.09, alpha: 0.75 },

  // Glass snowflakes
  { kind: 'crystal', baseX: 0.78, baseY: 0.18, ampX: 0.15, ampY: 0.13, freqX: 0.085, freqY: 0.095, phaseX: 0.7, phaseY: 2.4, sizeFrac: 0.50, maxSize: 205, vRot: -0.055, alpha: 0.9 },
  { kind: 'crystal', baseX: 0.10, baseY: 0.66, ampX: 0.16, ampY: 0.12, freqX: 0.095, freqY: 0.075, phaseX: 2.8, phaseY: 1.2, sizeFrac: 0.40, maxSize: 165, vRot: 0.065, alpha: 0.85 },
  { kind: 'crystal', baseX: 0.22, baseY: 0.36, ampX: 0.13, ampY: 0.14, freqX: 0.105, freqY: 0.085, phaseX: 4.5, phaseY: 0.4, sizeFrac: 0.30, maxSize: 118, vRot: 0.075, alpha: 0.8 },
  { kind: 'crystal', baseX: 0.72, baseY: 0.82, ampX: 0.14, ampY: 0.12, freqX: 0.115, freqY: 0.09, phaseX: 1.7, phaseY: 3.1, sizeFrac: 0.22, maxSize: 90, vRot: -0.085, alpha: 0.75 },
];

const WinterBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const heartSprite = createHeartSprite();
    const glassCrystalSprite = createGlassCrystalSprite();
    const dotSprite = createDotSprite();
    const crystalFlakeSprite = createCrystalFlakeSprite();

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.25);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const shapes: FloatingShape[] = FLOATING_SHAPES_CONFIG.map((cfg, idx) => ({
      ...cfg,
      rot: idx * 0.7,
    }));

    const flakeCount = width < 640 ? 24 : 32;
    const flakes: SnowFlake[] = Array.from({ length: flakeCount }, (_, i) => {
      const isCrystal = i % 5 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vy: isCrystal ? 0.42 + Math.random() * 0.4 : 0.48 + Math.random() * 0.7,
        vx: (Math.random() - 0.5) * 0.18,
        size: isCrystal ? 13 + Math.random() * 9 : 5 + Math.random() * 7,
        alpha: isCrystal ? 0.5 + Math.random() * 0.35 : 0.42 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        swayFreq: 0.012 + Math.random() * 0.015,
        swayAmp: 0.22 + Math.random() * 0.4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() > 0.5 ? 1 : -1) * (0.004 + Math.random() * 0.01),
        isCrystal,
      };
    });

    let rafId = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let isVisible = !document.hidden;

    const drawFrame = (now: number) => {
      const dtMs = Math.min(34, Math.max(0, now - lastTime));
      const dtSec = dtMs / 1000;
      const dtFrame = dtMs / 16.667;
      lastTime = now;
      elapsed += dtSec;

      ctx.clearRect(0, 0, width, height);

      // 1. Floating frosted glass hearts & snowflakes (smooth Lissajous paths)
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        const x = (s.baseX + Math.sin(elapsed * s.freqX + s.phaseX) * s.ampX) * width;
        const y = (s.baseY + Math.cos(elapsed * s.freqY + s.phaseY) * s.ampY) * height;
        const size = Math.min(width * s.sizeFrac, s.maxSize);
        if (!prefersReducedMotion) {
          s.rot += s.vRot * dtSec;
        }

        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.translate(x, y);
        ctx.rotate(s.rot);
        ctx.drawImage(
          s.kind === 'heart' ? heartSprite : glassCrystalSprite,
          -size * 0.5,
          -size * 0.5,
          size,
          size
        );
        ctx.restore();
      }

      // 2. Gentle falling snow overlay
      if (!prefersReducedMotion) {
        for (let i = 0; i < flakes.length; i++) {
          const f = flakes[i];
          f.phase += f.swayFreq * dtFrame;
          f.x += (f.vx + Math.sin(f.phase) * f.swayAmp) * dtFrame;
          f.y += f.vy * dtFrame;

          if (f.y > height + 22) {
            f.y = -22;
            f.x = Math.random() * width;
          }
          if (f.x > width + 22) f.x = -22;
          if (f.x < -22) f.x = width + 22;

          ctx.globalAlpha = f.alpha;
          if (f.isCrystal) {
            f.rot += f.vRot * dtFrame;
            ctx.save();
            ctx.translate(f.x, f.y);
            ctx.rotate(f.rot);
            ctx.drawImage(crystalFlakeSprite, -f.size * 0.5, -f.size * 0.5, f.size, f.size);
            ctx.restore();
          } else {
            ctx.drawImage(dotSprite, f.x - f.size * 0.5, f.y - f.size * 0.5, f.size, f.size);
          }
        }
      }

      ctx.globalAlpha = 1;

      if (!prefersReducedMotion && isVisible) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const handleVisibility = () => {
      isVisible = !document.hidden;
      cancelAnimationFrame(rafId);
      if (isVisible && !prefersReducedMotion) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    if (prefersReducedMotion) {
      drawFrame(performance.now());
    } else if (isVisible) {
      rafId = requestAnimationFrame(drawFrame);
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
      className="fixed inset-0 w-full h-full pointer-events-none z-[2] select-none"
    />
  );
};

export default React.memo(WinterBackground);
