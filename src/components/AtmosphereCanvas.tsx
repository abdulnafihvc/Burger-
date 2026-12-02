import { useEffect, useRef } from 'react';

interface AtmosphereCanvasProps {
  /** Ref holding current normalized stage scroll progress (0..1) */
  progressRef: React.MutableRefObject<number>;
}

interface EmberMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  hue: string;
  phase: number;
}

interface SmokePuff {
  x: number;
  y: number;
  radius: number;
  vy: number;
  vx: number;
  alpha: number;
}

export function AtmosphereCanvas({ progressRef }: AtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    let width = 1;
    let height = 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = [
      '232, 106, 23', // Ember orange
      '244, 180, 26', // Cheddar gold
      '255, 224, 184', // Toasted sesame glow
      '201, 51, 38', // Deep coal red
    ];

    const embers: EmberMote[] = Array.from({ length: 64 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 14,
      vy: -(10 + Math.random() * 24),
      size: 1.2 + Math.random() * 2.8,
      alpha: 0.16 + Math.random() * 0.42,
      hue: colors[i % colors.length],
      phase: Math.random() * Math.PI * 2,
    }));

    const smokePuffs: SmokePuff[] = Array.from({ length: 14 }, () => ({
      x: width * (0.25 + Math.random() * 0.5),
      y: height * (0.2 + Math.random() * 0.85),
      radius: 75 + Math.random() * 115,
      vy: -(8 + Math.random() * 14),
      vx: (Math.random() - 0.5) * 8,
      alpha: 0.02 + Math.random() * 0.032,
    }));

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const p = progressRef.current;

      // Skip draw once fully inside the shop interior & footer
      if (p > 0.97) {
        ctx.clearRect(0, 0, width, height);
        rafId = requestAnimationFrame(tick);
        return;
      }

      ctx.clearRect(0, 0, width, height);

      // Dive intensity (0 during Hero/Drop/Orbit/Layers, peaks ~1 during First-Person Dive 0.815..0.93)
      const diveT =
        p < 0.815
          ? 0
          : p < 0.915
            ? Math.min(1, (p - 0.815) / 0.1)
            : Math.max(0, 1 - (p - 0.915) / 0.055);
      const fadeOut = p > 0.92 ? Math.max(0, 1 - (p - 0.92) / 0.05) : 1;

      const cx = width * 0.5;
      const cy = height * 0.5;

      // 1. Subtle Rising Oak-Grill Smoke Wisps
      for (let i = 0; i < smokePuffs.length; i++) {
        const s = smokePuffs[i];
        if (!reducedMotion) {
          s.y += s.vy * dt * (1 + diveT * 2.2);
          s.x += (s.vx + Math.sin(now * 0.0006 + i) * 7) * dt;
          if (s.y < -s.radius) {
            s.y = height + s.radius * 0.7;
            s.x = width * (0.25 + Math.random() * 0.5);
          }
        }
        const grad = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, s.radius);
        const a = s.alpha * fadeOut * (1 + diveT * 0.7);
        grad.addColorStop(0, `rgba(218, 174, 134, ${a})`);
        grad.addColorStop(0.55, `rgba(145, 92, 54, ${a * 0.45})`);
        grad.addColorStop(1, 'rgba(14, 10, 8, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Glowing Oak Embers (drift upward normally, streak radially outward during First-Person Dive)
      for (let i = 0; i < embers.length; i++) {
        const e = embers[i];
        if (!reducedMotion) {
          if (diveT > 0.08) {
            const dx = e.x - cx;
            const dy = e.y - cy;
            const dist = Math.hypot(dx, dy) || 1;
            const speed = (140 + dist * 1.4) * diveT;
            e.x += (dx / dist) * speed * dt;
            e.y += (dy / dist) * speed * dt;

            if (e.x < -30 || e.x > width + 30 || e.y < -30 || e.y > height + 30) {
              const ang = Math.random() * Math.PI * 2;
              const r = 18 + Math.random() * 90;
              e.x = cx + Math.cos(ang) * r;
              e.y = cy + Math.sin(ang) * r;
            }
          } else {
            e.y += e.vy * dt;
            e.x += (e.vx + Math.sin(now * 0.0014 + e.phase) * 10) * dt;
            if (e.y < -16) {
              e.y = height + 16;
              e.x = Math.random() * width;
            }
            if (e.x < -16) e.x = width + 16;
            if (e.x > width + 16) e.x = -16;
          }
        }

        const flicker = 0.72 + Math.sin(now * 0.004 + e.phase) * 0.28;
        const alpha = e.alpha * flicker * fadeOut * (1 + diveT * 0.65);

        if (diveT > 0.15) {
          // Subtle motion-streak line rushing past camera during dive
          const dx = e.x - cx;
          const dy = e.y - cy;
          const dist = Math.hypot(dx, dy) || 1;
          const streakLen = Math.min(34, (8 + dist * 0.08) * diveT);
          ctx.strokeStyle = `rgba(${e.hue}, ${Math.min(0.85, alpha)})`;
          ctx.lineWidth = e.size * 0.75;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(
            e.x - (dx / dist) * streakLen,
            e.y - (dy / dist) * streakLen,
          );
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(${e.hue}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [progressRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full"
    />
  );
}
