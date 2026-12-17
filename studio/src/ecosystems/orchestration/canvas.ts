"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Frame = { w: number; h: number; t: number; dt: number };

/**
 * One <canvas>, one requestAnimationFrame loop.
 * - sizes the backing store for the device pixel ratio (capped at 2)
 * - pauses when the canvas is off-screen or the tab is hidden
 * - when `animate` is false (reduced motion) it only redraws on resize or when `redraw()` is called
 */
export function useAnimatedCanvas(render: (ctx: CanvasRenderingContext2D, f: Frame) => void, animate = true) {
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
    const s = { w: 0, h: 0, dpr: 1, raf: 0, t0: 0, last: 0, visible: true };

    const frame = (now: number) => {
      if (!s.t0) s.t0 = now;
      const dt = s.last ? Math.min(0.05, (now - s.last) / 1000) : 1 / 60;
      s.last = now;
      ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      ctx.clearRect(0, 0, s.w, s.h);
      if (s.w > 0 && s.h > 0) renderRef.current(ctx, { w: s.w, h: s.h, t: (now - s.t0) / 1000, dt });
    };
    drawRef.current = () => frame(performance.now());

    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (w === s.w && h === s.h && dpr === s.dpr) return;
      s.w = w;
      s.h = h;
      s.dpr = dpr;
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
      if (s.raf || !animate || !s.visible || document.hidden) return;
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
      s.visible = e.isIntersecting;
      if (s.visible) start();
      else stop();
    });
    io.observe(wrap);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    start();
    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [animate]);

  const redraw = useCallback(() => drawRef.current(), []);
  return { wrapRef, canvasRef, size, redraw };
}

/** Pre-rendered glowing point (bright core, coloured halo) — drawImage is far cheaper than arc + shadowBlur. */
export function makeSprite(color: string, px = 48, core = 0.95) {
  const c = document.createElement("canvas");
  c.width = px;
  c.height = px;
  const g = c.getContext("2d")!;
  const r = px / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, `rgba(255,255,255,${core})`);
  grad.addColorStop(0.1, mix(color, 0.55));
  grad.addColorStop(0.24, color);
  grad.addColorStop(0.5, hexA(color, 0.26));
  grad.addColorStop(1, hexA(color, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, px, px);
  return c;
}

/** Soft coloured glow without a core (halos, floors). */
export function makeGlow(color: string, px = 128, a = 0.5) {
  const c = document.createElement("canvas");
  c.width = px;
  c.height = px;
  const g = c.getContext("2d")!;
  const r = px / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, hexA(color, a));
  grad.addColorStop(0.5, hexA(color, a * 0.32));
  grad.addColorStop(1, hexA(color, 0));
  g.fillStyle = grad;
  g.fillRect(0, 0, px, px);
  return c;
}

export function mix(hex: string, k: number) {
  const n = parseInt(hex.replace("#", ""), 16);
  const ch = (v: number) => Math.round(v + (255 - v) * k);
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}

export function hexA(hex: string, a: number) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a < 0 ? 0 : a > 1 ? 1 : a})`;
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Canvas font string using the UI family (Onest) or the figures family (Spline Sans Mono). */
export function canvasFont(px: number, weight = 500, mono = false) {
  return mono ? `${weight} ${px}px "Spline Sans Mono", ui-monospace, monospace` : `${weight} ${px}px "Onest Variable", ui-sans-serif, system-ui, sans-serif`;
}
