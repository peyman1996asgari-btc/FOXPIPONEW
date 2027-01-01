import { useEffect, useRef } from 'react';
import styles from './ParticleField.module.css';

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  tint: number;
}

const LINK = 120;
const REACH = 160;
const FRAME_MS = 1000 / 30;

/**
 * Glowing particles joined by fine lines, behind the content of its parent. They lean towards a finger or the
 * pointer. Kept light: few particles, 30 frames a second, and nothing runs off screen or with motion off.
 */
export function ParticleField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const context = canvas?.getContext('2d');
    if (!canvas || !host || !context || typeof ResizeObserver === 'undefined') return;

    let dots: Dot[] = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let visible = true;
    const pointer = { x: -1e4, y: -1e4, until: 0 };
    const still = () => document.documentElement.getAttribute('data-motion') === 'off';
    const colours = () => {
      const style = getComputedStyle(canvas);
      return ['--color-grad-1', '--color-grad-2', '--color-grad-3'].map((v) =>
        style.getPropertyValue(v).trim(),
      );
    };
    let palette = colours();
    // One soft glow per colour, drawn once and stamped for every particle.
    let glows: HTMLCanvasElement[] = [];
    const makeGlows = () => {
      glows = palette.map((colour) => {
        const c = document.createElement('canvas');
        c.width = c.height = 32;
        const g = c.getContext('2d');
        if (g && colour) {
          g.fillStyle = colour;
          g.shadowColor = colour;
          g.shadowBlur = 12;
          g.beginPath();
          g.arc(16, 16, 5, 0, Math.PI * 2);
          g.fill();
          g.fill();
        }
        return c;
      });
    };
    makeGlows();

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      width = host.clientWidth;
      height = host.clientHeight;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      const count = Math.min(90, Math.max(24, Math.round((width * height) / 14_000)));
      dots = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        r: 5 + Math.random() * 7,
        tint: i % 3,
      }));
      draw();
    };

    const line = (x1: number, y1: number, x2: number, y2: number, strength: number, colour: string) => {
      context.globalAlpha = strength;
      context.strokeStyle = colour;
      context.beginPath();
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
      context.stroke();
    };

    function draw() {
      if (!context) return;
      context.clearRect(0, 0, width, height);
      context.lineWidth = 1;
      const touching = performance.now() < pointer.until;
      for (let i = 0; i < dots.length; i++) {
        const a = dots[i]!;
        for (let j = i + 1; j < dots.length; j++) {
          const b = dots[j]!;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) line(a.x, a.y, b.x, b.y, (1 - d / LINK) * 0.35, palette[a.tint]!);
        }
        if (touching) {
          const d = Math.hypot(a.x - pointer.x, a.y - pointer.y);
          if (d < REACH) line(a.x, a.y, pointer.x, pointer.y, (1 - d / REACH) * 0.7, palette[a.tint]!);
        }
        context.globalAlpha = 0.85;
        context.drawImage(glows[a.tint]!, a.x - a.r, a.y - a.r, a.r * 2, a.r * 2);
      }
      context.globalAlpha = 1;
    }

    const step = () => {
      const touching = performance.now() < pointer.until;
      for (const p of dots) {
        if (touching) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d < REACH && d > 30) {
            p.vx += (dx / d) * 0.03;
            p.vy += (dy / d) * 0.03;
          }
        }
        // Pushed particles settle back to their slow drift.
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 0.4) {
          p.vx *= 0.96;
          p.vy *= 0.96;
        }
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx = -p.vx;
        if (p.y < 0 || p.y > height) p.vy = -p.vy;
        p.x = Math.min(width, Math.max(0, p.x));
        p.y = Math.min(height, Math.max(0, p.y));
      }
    };

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!visible || document.hidden || still() || now - last < FRAME_MS) return;
      last = now;
      step();
      draw();
    };

    const touch = (event: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      pointer.until = performance.now() + (event.pointerType === 'mouse' ? 4000 : 1500);
    };

    const sizes = new ResizeObserver(resize);
    sizes.observe(host);
    const seen =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver((entries) => (visible = entries.some((e) => e.isIntersecting)));
    seen?.observe(canvas);
    const theme = new MutationObserver(() => {
      palette = colours();
      makeGlows();
      draw();
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    host.addEventListener('pointermove', touch, { passive: true });
    host.addEventListener('pointerdown', touch, { passive: true });
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      seen?.disconnect();
      theme.disconnect();
      host.removeEventListener('pointermove', touch);
      host.removeEventListener('pointerdown', touch);
    };
  }, []);

  return <canvas ref={ref} className={styles.field} aria-hidden="true" data-particles="" />;
}
