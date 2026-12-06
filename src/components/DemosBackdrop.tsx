import { useEffect, useLayoutEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { useTheme } from './ThemeProvider';

interface DemosBackdropProps {
  accentColor: string;
}

interface Shockwave {
  x: number;
  y: number;
  startTime: number;
  duration: number;
  maxRadius: number;
  color: string;
}

export default function DemosBackdrop({ accentColor }: DemosBackdropProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: -1000, y: -1000, active: false });
  const accentRef = useRef(accentColor);
  const themeDarkRef = useRef(isDark);
  const shockwaveRef = useRef<Shockwave | null>(null);
  const paintNowRef = useRef<((advance?: boolean) => void) | null>(null);

  useLayoutEffect(() => {
    accentRef.current = accentColor;
    themeDarkRef.current = isDark;
    paintNowRef.current?.(false);
  }, [accentColor, isDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onMove = (e: MouseEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY, active: true };
    };

    const onLeave = () => {
      pointerRef.current.active = false;
    };

    const onThemeWave = (ev: Event) => {
      const custom = ev as CustomEvent<{ x: number; y: number; nextTheme: string }>;
      const ox = custom.detail?.x ?? width * 0.5;
      const oy = custom.detail?.y ?? height * 0.2;
      const maxRadius = Math.hypot(width, height) * 1.15;
      shockwaveRef.current = {
        x: ox,
        y: oy,
        startTime: performance.now(),
        duration: 950,
        maxRadius,
        color: custom.detail?.nextTheme === 'dark' ? '#00D6A0' : '#F5B51B'
      };
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseleave', onLeave);
    window.addEventListener('ep-theme-wave', onThemeWave);

    let tick = 0;

    const paintFrame = (advance = true) => {
      if (advance) tick += 0.015;
      ctx.clearRect(0, 0, width, height);

      const dark = themeDarkRef.current;
      const spacing = width < 768 ? 34 : 38;
      const radiusInfluence = 215;
      const linkRadius = 128;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;
      const accent = accentRef.current || '#00D6A0';

      const now = performance.now();
      let waveRadius = -1;
      let waveProgress = 0;
      const sw = shockwaveRef.current;
      if (sw) {
        const elapsed = now - sw.startTime;
        if (elapsed >= sw.duration) {
          shockwaveRef.current = null;
        } else {
          waveProgress = elapsed / sw.duration;
          const eased = 1 - Math.pow(1 - waveProgress, 3);
          waveRadius = eased * sw.maxRadius;
        }
      }

      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      const litNodes: Array<{ x: number; y: number; weight: number }> = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const baseX = c * spacing;
          const baseY = r * spacing;

          const wave = Math.sin(c * 0.34 + tick) * Math.cos(r * 0.34 + tick * 0.85);
          let drawX = baseX;
          let drawY = baseY + wave * 1.6;
          let dotSize = 1.05;
          let glowStrength = 0;

          if (pointerRef.current.active) {
            const dx = px - baseX;
            const dy = py - baseY;
            const dist = Math.hypot(dx, dy);

            if (dist < radiusInfluence && dist > 0.001) {
              const norm = 1 - dist / radiusInfluence;
              const pull = norm * norm * 10.5;
              drawX -= (dx / dist) * pull;
              drawY -= (dy / dist) * pull;
              dotSize = 1.15 + norm * 2.25;
              glowStrength = norm;
              if (dist < linkRadius && litNodes.length < 36) {
                litNodes.push({ x: drawX, y: drawY, weight: norm });
              }
            }
          }

          if (waveRadius > 0 && sw) {
            const wdx = baseX - sw.x;
            const wdy = baseY - sw.y;
            const wDist = Math.hypot(wdx, wdy);
            const band = Math.abs(wDist - waveRadius);
            if (band < 110 && wDist > 0.001) {
              const crest = (1 - band / 110) * (1 - waveProgress * 0.7);
              drawX += (wdx / wDist) * crest * 12;
              drawY += (wdy / wDist) * crest * 12;
              dotSize += crest * 2.1;
              glowStrength = Math.max(glowStrength, crest);
            }
          }

          if (glowStrength > 0.07) {
            ctx.fillStyle = accent;
            ctx.globalAlpha = dark ? 0.2 + glowStrength * 0.75 : 0.28 + glowStrength * 0.65;
          } else {
            ctx.fillStyle = dark ? '#FFFFFF' : '#1E293B';
            ctx.globalAlpha = dark ? 0.1 + wave * 0.03 : 0.14 + wave * 0.03;
          }

          ctx.beginPath();
          ctx.arc(drawX, drawY, dotSize, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Magnetic constellation lines connecting active cursor nodes
      if (litNodes.length > 1) {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 0.85;
        for (let i = 0; i < litNodes.length; i++) {
          const a = litNodes[i];
          for (let j = i + 1; j < litNodes.length; j++) {
            const b = litNodes[j];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < spacing * 1.65) {
              ctx.globalAlpha = (dark ? 0.26 : 0.28) * Math.min(a.weight, b.weight);
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
      }

      // Theme turn shockwave ring highlight
      if (waveRadius > 0 && sw) {
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = (1 - waveProgress) * (dark ? 0.55 : 0.45);
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, waveRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Architectural cursor crosshair & compass ring
      if (pointerRef.current.active) {
        ctx.globalAlpha = dark ? 0.11 : 0.09;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px - 68, py);
        ctx.lineTo(px + 68, py);
        ctx.moveTo(px, py - 68);
        ctx.lineTo(px, py + 68);
        ctx.stroke();

        ctx.globalAlpha = dark ? 0.18 : 0.15;
        ctx.beginPath();
        ctx.arc(px, py, 28, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
    };

    paintNowRef.current = paintFrame;

    const loop = () => {
      paintFrame(true);
      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    loop();

    return () => {
      paintNowRef.current = null;
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('ep-theme-wave', onThemeWave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-colors duration-700">
      {/* Mood-Specific Atmospheric Base Wash */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 90% 55% at 50% -10%, rgba(255,255,255,0.035) 0%, #070709 65%, #050507 100%)'
            : 'radial-gradient(ellipse 95% 65% at 22% 0%, #FFFFFF 0%, #F4F2EC 52%, #EAE6DC 100%)'
        }}
      />

      {/* Fine Architectural Engineering Grid */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: isDark ? 0.05 : 0.065,
          backgroundImage: isDark
            ? 'linear-gradient(to right, rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.7) 1px, transparent 1px)'
            : 'linear-gradient(to right, rgba(15,23,42,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.5) 1px, transparent 1px)',
          backgroundSize: '152px 152px',
          maskImage: 'radial-gradient(ellipse 88% 76% at 50% 25%, black 35%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 88% 76% at 50% 25%, black 35%, transparent 100%)'
        }}
      />

      {/* Mood-Adaptive Prism & Aurora Meshes */}
      <motion.div
        animate={{
          x: [0, 40, -25, 0],
          y: [0, -28, 22, 0],
          scale: [1, 1.1, 0.95, 1]
        }}
        transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-36 right-[-6%] w-[640px] h-[540px] rounded-full blur-[135px] transition-all duration-700"
        style={{
          background: accentColor,
          opacity: isDark ? 0.22 : 0.24
        }}
      />

      <motion.div
        animate={{
          x: [0, -32, 26, 0],
          y: [0, 34, -18, 0],
          scale: [1, 0.94, 1.07, 1]
        }}
        transition={{ duration: 19, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-[24%] -left-40 w-[580px] h-[560px] rounded-full blur-[145px] transition-all duration-700"
        style={{
          background: isDark ? '#00D6A0' : '#34D399',
          opacity: isDark ? 0.16 : 0.22
        }}
      />

      <motion.div
        animate={{
          x: [0, 26, -24, 0],
          y: [0, -24, 26, 0]
        }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="hidden md:block absolute bottom-[-15%] right-[20%] w-[520px] h-[460px] rounded-full blur-[150px] transition-all duration-700"
        style={{
          background: isDark ? '#6366F1' : '#38BDF8',
          opacity: isDark ? 0.15 : 0.18
        }}
      />

      {/* Interactive Constellation & Ripple Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

      {/* Subtle Horizon Specular Line on Dark / Prism Sheen on Light */}
      <div
        className="pointer-events-none absolute top-0 left-0 right-0 h-[1px] opacity-40"
        style={{
          background: `linear-gradient(90deg, transparent 10%, ${accentColor} 50%, transparent 90%)`
        }}
      />
    </div>
  );
}
