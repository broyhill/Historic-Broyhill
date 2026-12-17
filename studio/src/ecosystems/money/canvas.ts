"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Frame = { w: number; h: number; dpr: number; t: number; dt: number; resized: boolean };

/**
 * One <canvas>, one requestAnimationFrame loop.
 * - backing store sized for devicePixelRatio (capped at 2)
 * - the loop pauses while the canvas is off screen (IntersectionObserver) or the tab is hidden
 * - the render callback decides whether to paint (it clears the canvas itself), so a still scene costs nothing
 * - with `animate = false` (reduced motion) it only paints on resize or when `redraw()` is called
 */
export function useCanvasLoop(render: (ctx: CanvasRenderingContext2D, f: Frame) => void, animate = true) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderRef = useRef(render);
  renderRef.current = render;
  const drawRef = useRef<() => void>(() => {});
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = { w: 0, h: 0, dpr: 1, raf: 0, t0: 0, last: 0, onScreen: true, resized: true };

    const frame = (now: number) => {
      if (!s.t0) s.t0 = now;
      const dt = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60;
      s.last = now;
      if (s.w <= 0 || s.h <= 0) return;
      renderRef.current(ctx, { w: s.w, h: s.h, dpr: s.dpr, t: (now - s.t0) / 1000, dt, resized: s.resized });
      s.resized = false;
    };
    drawRef.current = () => frame(performance.now());

    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (w === s.w && h === s.h && dpr === s.dpr) return;
      Object.assign(s, { w, h, dpr, resized: true });
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      setSize({ w, h });
      frame(performance.now());
    };

    const loop = (now: number) => {
      frame(now);
      s.raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (s.raf || !animate || !s.onScreen || document.hidden) return;
      s.last = 0;
      s.raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();
    const io = new IntersectionObserver(([e]) => {
      s.onScreen = e.isIntersecting;
      if (s.onScreen) start();
      else stop();
    });
    io.observe(wrap);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    start();
    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [animate]);

  const redraw = useCallback(() => drawRef.current(), []);
  return { wrapRef, canvasRef, size, redraw };
}

/* ───────────────────────── colour ───────────────────────── */

export type RGB = [number, number, number];
export function hex(h: string): RGB {
  const s = h.replace("#", "");
  const n = parseInt(s.length === 3 ? s.split("").map((x) => x + x).join("") : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const mixRGB = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const rgb = (c: RGB, a = 1) => (a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, a)})`);
export function hexA(h: string, a: number) {
  const c = hex(h);
  return `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a))})`;
}

/* ───────────────────────── easing ───────────────────────── */

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const easeOutQuart = (x: number) => 1 - Math.pow(1 - clamp01(x), 4);
export const easeInOutCubic = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
export const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

/* ───────────────────────── fonts for canvas text ───────────────────────── */

const fam: Record<string, string | null> = {};
function family(v: string) {
  if (typeof window === "undefined") return "";
  if (fam[v] === undefined) fam[v] = getComputedStyle(document.documentElement).getPropertyValue(v).trim() || null;
  return fam[v] ? `${fam[v]}, ` : "";
}
export const monoFont = (px: number, weight = 450) => `${weight} ${px}px ${family("--font-geist-mono")}ui-monospace, SFMono-Regular, Menlo, monospace`;
export const sansFont = (px: number, weight = 450) => `${weight} ${px}px ${family("--font-geist")}ui-sans-serif, system-ui, sans-serif`;
