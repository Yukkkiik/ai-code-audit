"use client";
import { useEffect, useRef } from "react";

// Meniru efek video referensi: cincin garis pendek yang mengejar kursor, berdenyut, dan berwarna menurut arah.
const STOPS = [[66, 103, 210], [120, 90, 180], [205, 70, 85], [232, 130, 50], [240, 190, 50], [205, 70, 85], [66, 103, 210]];
const COLORS = Array.from({ length: 48 }, (_, i) => {
  const p = (i / 48) * (STOPS.length - 1);
  const k = Math.floor(p);
  return `rgb(${STOPS[k].map((v, c) => Math.round(v + (STOPS[k + 1][c] - v) * (p - k))).join(" ")})`;
});
const TAU = Math.PI * 2;

export function HeroParticles() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let visible = true;
    let width = 0;
    let height = 0;
    let scale = 1;
    const center = { x: 0, y: 0 };
    let pointer: { x: number; y: number } | null = null;
    let ring: { a: number; r: number }[] = [];
    let dust: { x: number; y: number; c: string }[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scale = Math.min(1, Math.max(0.5, width / 1300));
      center.x = width / 2;
      center.y = height / 2;
      ring = [];
      for (let r = 130; r <= 540; r += 30) {
        const n = Math.round((TAU * r) / 36);
        for (let i = 0; i < n; i++) ring.push({ a: (i / n) * TAU + r * 0.013, r: r + (Math.random() - 0.5) * 12 });
      }
      dust = Array.from({ length: Math.round((width * height) / 5000) }, () => ({
        x: Math.random() * width, y: Math.random() * height, c: COLORS[Math.floor(Math.random() * COLORS.length)],
      }));
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const t = now / 1000;
      // Tanpa kursor, pusat melayang pelan.
      const goal = pointer ?? { x: width * (0.5 + 0.22 * Math.sin(t * 0.37)), y: height * (0.5 + 0.18 * Math.sin(t * 0.53)) };
      const follow = 1 - Math.exp(-dt * 2.6);
      center.x += (goal.x - center.x) * follow;
      center.y += (goal.y - center.y) * follow;

      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = 0.35;
      for (const d of dust) {
        ctx.fillStyle = d.c;
        ctx.fillRect(d.x, d.y, 1.2, 1.2);
      }
      ctx.lineCap = "round";
      const peak = 320 + 45 * Math.sin(t * 1.1);
      for (const p of ring) {
        const r = p.r + 18 * Math.sin(t * 1.7 + p.a * 3 + p.r * 0.021);
        const weight = Math.exp(-(((r - peak) / 105) ** 2));
        if (weight < 0.06) continue;
        const a = p.a + 0.04 * Math.sin(t * 0.6 + p.r * 0.01);
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const x = center.x + cos * r * scale;
        const y = center.y + sin * r * scale;
        if (x < -10 || y < -10 || x > width + 10 || y > height + 10) continue;
        const length = 6 * weight * scale;
        const turn = (((a + t * 0.12) / TAU) % 1 + 1) % 1;
        ctx.strokeStyle = COLORS[Math.floor(turn * COLORS.length)];
        ctx.globalAlpha = Math.min(1, weight * 1.1);
        ctx.lineWidth = 0.8 + 2.2 * weight;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cos * length, y + sin * length);
        ctx.stroke();
      }
      frame = requestAnimationFrame(draw);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (motion.matches || !visible) ctx.clearRect(0, 0, width, height);
      else frame = requestAnimationFrame(draw);
    };
    const move = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      pointer = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height ? { x, y } : null;
    };
    const leave = () => { pointer = null; };
    const sizes = new ResizeObserver(() => { resize(); sync(); });
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    sizes.observe(canvas);
    seen.observe(canvas);
    motion.addEventListener("change", sync);
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      seen.disconnect();
      motion.removeEventListener("change", sync);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);
  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full w-full" />;
}
