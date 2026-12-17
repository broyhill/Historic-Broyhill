"use client";

import { motion } from "framer-motion";
import { useReducedMotion } from "./reduced-motion";
import { useEffect, useRef, useState } from "react";
import { STAGES, STAGE_INDEX, type StageId, type StageTotals } from "./stages";
import { moneyShort } from "./format";
import { clamp01, easeInOutCubic, easeOutBack, easeOutCubic, hexA, makeGlow, makeSprite, useAnimatedCanvas } from "./canvas";
import { CountUp } from "./countup";

/** A deal moved on the board: the funnel answers with a token flight (and a quota hit when it is won). */
export type FlowSignal = { key: number; from: StageId; to: StageId; value: number };

/** Chance that a token drops out when it crosses ring 1…5 (Lead→Qualified … Negotiation→Won). */
const DROP = [0.34, 0.29, 0.25, 0.21, 0.18];
const TILT = 0.27; // ellipse squash = camera pitch

/* ── geometry shared by the canvas and the DOM labels ──────── */
type Geo = { compact: boolean; cx: number; ys: number[]; rs: number[]; rMax: number; rMin: number; spoutY: number; qx: number; qy: number; qr: number; labelX: number; labelW: number; top: number; bottom: number };

function geometry(w: number, h: number): Geo {
  const compact = w < 600;
  const top = compact ? 150 : 96;
  const bottom = compact ? h - 196 : h - 58;
  const rMax = compact ? Math.min(w * 0.27, 100) : Math.min(w * 0.168, 142, (bottom - top) * 0.66);
  const cx = compact ? w * 0.64 : Math.max(w * 0.43, 196 + rMax + 12);
  const rMin = rMax * 0.17;
  const ys: number[] = [];
  const rs: number[] = [];
  for (let i = 0; i < 6; i++) {
    ys.push(top + ((bottom - top) * i) / 5);
    rs.push(rMin + (rMax - rMin) * Math.pow(1 - i / 5, 1.45));
  }
  const qr = compact ? 52 : Math.min(84, h * 0.235, (w - cx - rMax) * 0.3);
  const qx = compact ? Math.max(qr + 34, w * 0.3) : Math.min(w - qr - 52, cx + rMax + (w - cx - rMax) * 0.5);
  const qy = compact ? h - 96 : top + (bottom - top) * 0.5;
  return { compact, cx, ys, rs, rMax, rMin, spoutY: bottom + 16, qx, qy, qr, labelX: compact ? 16 : 24, labelW: compact ? Math.max(96, cx - rMax - 34) : 150, top, bottom };
}

type Tok = {
  k: 0 | 1 | 2 | 3 | 4; // 0 flowing · 1 dropped out · 2 shot to quota · 3 rush down the funnel · 4 hop between rings
  s: number;
  th: number;
  f: number;
  v: number;
  w: number;
  next: number;
  born: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  t0: number;
  dur: number;
  a: number;
  b: number;
  p: number[];
  trail: number[];
  value: number;
};

type Props = {
  totals: StageTotals;
  leads: number;
  wonValues: number[];
  quota: number;
  commitFrac: number;
  signal: FlowSignal | null;
  mode: "Count" | "Value";
  delay?: number;
};

/**
 * Dealflow's signature hero — a 3D glass funnel drawn on one Canvas 2D with its own projection.
 * Deal tokens pour in at the top, swirl down through six stage rings, some drop out,
 * and won deals shoot out of the spout into the quota ring, which fills with a spring.
 */
export function PipelineFunnel({ totals, leads, wonValues, quota, commitFrac, signal, mode, delay = 0 }: Props) {
  const reduce = !!useReducedMotion();
  const toks = useRef<Tok[]>([]);
  const sparks = useRef<{ x: number; y: number; vx: number; vy: number; age: number }[]>([]);
  const pulses = useRef<number[]>([0, 0, 0, 0, 0, 0]);
  const hoverStage = useRef(-1);
  const queue = useRef<FlowSignal[]>([]);
  const sp = useRef<{ stage: HTMLCanvasElement[]; slate: HTMLCanvasElement; amber: HTMLCanvasElement; head: HTMLCanvasElement; glowE: HTMLCanvasElement; glowI: HTMLCanvasElement } | null>(null);
  const st = useRef({ seeded: false, spawn: 0, burst: 0, inflight: 0, fill: 0, fillV: 0, flash: 0, rand: 0.137, shownPct: -1, shownAmt: -1 });
  const live = useRef({ won: totals.donated.value, quota, commitFrac, wonValues });
  live.current = { won: totals.donated.value, quota, commitFrac, wonValues };
  const pctRef = useRef<HTMLSpanElement>(null);
  const amtRef = useRef<HTMLSpanElement>(null);
  const [hover, setHover] = useState(-1);

  // board moves → token flights
  const lastKey = useRef(signal?.key ?? 0);
  useEffect(() => {
    if (!signal || signal.key === lastKey.current) return;
    lastKey.current = signal.key;
    if (!reduce) queue.current.push(signal);
  }, [signal, reduce]);

  const rnd = () => {
    // tiny LCG (deterministic across reloads)
    const S = st.current;
    S.rand = (S.rand * 9301 + 49297) % 233280;
    return S.rand / 233280;
  };

  const { wrapRef, canvasRef, size, redraw } = useAnimatedCanvas((ctx, { w, h, t, dt }) => {
    const G = geometry(w, h);
    const S = st.current;
    const Lv = live.current;
    const T = reduce ? 99 : t - delay;
    if (!sp.current) {
      sp.current = {
        stage: STAGES.map((s) => makeSprite(s.glow, 40)),
        slate: makeSprite("#94A3B8", 32, 0.5),
        amber: makeSprite("#F59E0B", 32, 0.7),
        head: makeSprite("#F6D37A", 64, 1),
        glowE: makeGlow("#D7263D", 160, 0.55),
        glowI: makeGlow("#5B6CF0", 160, 0.45),
      };
    }
    const SP = sp.current;
    const { cx, ys, rs, rMax, rMin, spoutY, qx, qy, qr } = G;
    const rAt = (s: number) => rMin + (rMax - rMin) * Math.pow(1 - clamp01(s / 5), 1.45);
    const yAt = (s: number) => G.top + ((G.bottom - G.top) * s) / 5;
    const stageOf = (s: number) => Math.max(0, Math.min(5, Math.floor(s)));

    /* ── seed: a funnel that already looks busy, revealed top → bottom ── */
    if (!S.seeded) {
      S.seeded = true;
      const n = reduce ? 60 : 58;
      for (let i = 0; i < n; i++) {
        const s = 5 * Math.pow(rnd(), 1.25) * 0.98;
        toks.current.push(newTok(s, reduce ? -99 : 0.28 + s * 0.09 + rnd() * 0.12));
      }
      if (!reduce) {
        S.inflight = Lv.wonValues.reduce((a, b) => a + b, 0);
      }
    }
    function newTok(s: number, born: number): Tok {
      return { k: 0, s, th: rnd() * Math.PI * 2, f: 0.28 + rnd() * 0.62, v: 0.5 + rnd() * 0.42, w: (rnd() > 0.5 ? 1 : -1) * (0.7 + rnd() * 0.6), next: Math.floor(s) + 1, born, x: 0, y: 0, vx: 0, vy: 0, age: 0, t0: 0, dur: 0, a: 0, b: 0, p: [], trail: [], value: 0 };
    }

    /* ── spawning ── */
    if (!reduce) {
      if (T > 0.3) {
        S.spawn += dt * (T < 1.1 ? 26 : 11);
        while (S.spawn >= 1) {
          S.spawn -= 1;
          toks.current.push(newTok(-0.55 - rnd() * 0.35, T));
        }
      }
      // intro: the quarter's won deals rush down and shoot into the quota ring, one after another
      while (S.burst < Lv.wonValues.length && T > 0.3 + S.burst * 0.085) {
        const tk = newTok(0, T);
        tk.k = 3;
        tk.t0 = t;
        tk.dur = 0.36;
        tk.a = 0;
        tk.b = 5;
        tk.f = 0.15;
        tk.value = Lv.wonValues[S.burst];
        toks.current.push(tk);
        S.burst += 1;
      }
      // board moves
      while (queue.current.length) {
        const sig = queue.current.shift()!;
        const a = STAGE_INDEX[sig.from];
        const b = STAGE_INDEX[sig.to];
        const tk = newTok(a, T);
        tk.t0 = t;
        tk.a = a;
        tk.b = b;
        tk.f = 0.2;
        if (sig.to === "donated") {
          tk.k = 3;
          tk.dur = 0.3 + (5 - a) * 0.07;
          tk.value = sig.value;
          S.inflight += sig.value;
        } else {
          tk.k = 4;
          tk.dur = 0.5;
        }
        toks.current.push(tk);
      }
    }

    /* ── quota fill spring ── */
    // reduced motion can switch on after the first frame (hydration-safe flag): no deal is still in flight then
    if (reduce) S.inflight = 0;
    const target = Math.max(0, (Lv.won - S.inflight) / Lv.quota);
    if (reduce) {
      S.fill = target;
    } else {
      const acc = 64 * (target - S.fill) - 10.5 * S.fillV;
      S.fillV += acc * dt;
      S.fill += S.fillV * dt;
    }
    const fill = Math.max(0, S.fill);
    S.flash = Math.max(0, S.flash - dt * 2.2);
    for (let i = 0; i < 6; i++) pulses.current[i] = Math.max(hoverStage.current === i ? 0.6 : 0, pulses.current[i] - dt * 1.6);

    const pctNow = Math.round(fill * 100);
    if (pctNow !== S.shownPct && pctRef.current) {
      S.shownPct = pctNow;
      pctRef.current.textContent = `${pctNow}%`;
    }
    const amtNow = Math.round((fill * Lv.quota) / 10000);
    if (amtNow !== S.shownAmt && amtRef.current) {
      S.shownAmt = amtNow;
      amtRef.current.textContent = moneyShort(amtNow * 10000);
    }

    const intro = (i: number) => (reduce ? 1 : clamp01((T - 0.04 - i * 0.07) / 0.42));
    const bodyA = reduce ? 1 : easeOutCubic(clamp01((T - 0.22) / 0.5));

    /* ── floor + halos ── */
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = 0.55 * bodyA;
    ctx.drawImage(SP.glowI, cx - rMax * 1.25, ys[0] - rMax * 0.75, rMax * 2.5, rMax * 1.5);
    ctx.globalAlpha = (0.7 + S.flash * 0.6) * bodyA;
    ctx.drawImage(SP.glowE, cx - rMax * 0.75, spoutY - rMax * 0.32, rMax * 1.5, rMax * 0.64);
    ctx.globalAlpha = (0.55 + S.flash * 0.5) * bodyA;
    ctx.drawImage(SP.glowE, qx - qr * 1.9, qy - qr * 1.9, qr * 3.8, qr * 3.8);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    /* ── mouth interior (depth) ── */
    {
      const e = easeOutBack(intro(0));
      const g = ctx.createRadialGradient(cx, ys[0] + rs[0] * TILT * 0.5, 0, cx, ys[0], rs[0]);
      g.addColorStop(0, `rgba(5,10,24,${0.75 * bodyA})`);
      g.addColorStop(1, `rgba(20,32,70,${0.35 * bodyA})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, ys[0], rs[0] * e, rs[0] * TILT * e, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    /* ── rings: back halves ── */
    const ringY = (i: number) => ys[i] - (1 - easeOutCubic(intro(i))) * 22;
    const ringR = (i: number) => rs[i] * (0.55 + 0.45 * easeOutBack(intro(i)));
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const a = intro(i);
      if (a <= 0) continue;
      ctx.strokeStyle = hexA(STAGES[i].glow, (0.22 + pulses.current[i] * 0.3) * a);
      ctx.beginPath();
      ctx.ellipse(cx, ringY(i), ringR(i), ringR(i) * TILT, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }

    /* ── token positions ── */
    const tokPos = (tk: Tok, out: number[]) => {
      const r = rAt(tk.s) * tk.f;
      const sn = Math.sin(tk.th);
      out[0] = cx + r * Math.cos(tk.th);
      out[1] = yAt(tk.s) + r * TILT * sn;
      out[2] = sn;
    };
    const tmp = [0, 0, 0];

    // update flowing tokens
    if (!reduce) {
      for (const tk of toks.current) {
        if (tk.k === 0) {
          if (T < tk.born) continue;
          tk.s += tk.v * dt * (tk.s < 0 ? 1.6 : 1);
          tk.th += tk.w * dt * (1 + Math.max(0, tk.s) * 0.3);
          if (tk.s >= tk.next) {
            const k = tk.next; // crossing ring k
            tk.next += 1;
            if (k >= 1 && k <= 5 && rnd() < DROP[k - 1]) {
              tokPos(tk, tmp);
              tk.k = 1;
              tk.x = tmp[0];
              tk.y = tmp[1];
              const out = Math.cos(tk.th) >= 0 ? 1 : -1;
              tk.vx = out * (46 + rnd() * 56);
              tk.vy = 8 + rnd() * 26;
              tk.age = 0;
            } else if (k >= 5) {
              shoot(tk, t);
            }
          }
        }
      }
    }
    function shoot(tk: Tok, now: number) {
      const head = -Math.PI / 2 + Math.PI * 2 * Math.min(1, Math.max(0.02, fill));
      const x0 = cx;
      const y0 = spoutY + 4;
      const x2 = qx + Math.cos(head) * qr;
      const y2 = qy + Math.sin(head) * qr;
      const x1 = G.compact ? (x0 + x2) / 2 + 30 : (x0 + x2) / 2 - 24;
      const y1 = G.compact ? Math.min(h - 12, Math.max(y0, y2) + 30) : Math.min(h - 12, Math.max(y0, y2) + 52);
      tk.k = 2;
      tk.p = [x0, y0, x1, y1, x2, y2];
      tk.t0 = now;
      tk.dur = tk.value ? 0.55 : 0.62 + rnd() * 0.16;
      tk.trail = [];
    }

    /* ── back tokens (seen through the glass) ── */
    ctx.globalCompositeOperation = "lighter";
    const drawFlow = (front: boolean) => {
      for (const tk of toks.current) {
        if (tk.k !== 0) continue;
        if (!reduce && T < tk.born) continue;
        tokPos(tk, tmp);
        if (tmp[2] >= 0 !== front) continue;
        const appear = reduce ? 1 : clamp01((T - tk.born) / 0.35) * (tk.s < 0 ? clamp01(1 + tk.s * 1.6) : 1);
        const depth = (tmp[2] + 1) / 2;
        const size = (9 + 9 * depth) * (front ? 1 : 0.8) * (0.5 + 0.5 * appear);
        ctx.globalAlpha = (front ? 0.95 : 0.38) * appear;
        ctx.drawImage(SP.stage[stageOf(tk.s)], tmp[0] - size / 2, tmp[1] - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    };
    drawFlow(false);

    /* ── glass bands (front surfaces) ── */
    if (bodyA > 0) {
      for (let i = 0; i < 5; i++) {
        const r0 = rs[i];
        const r1 = rs[i + 1];
        ctx.beginPath();
        ctx.ellipse(cx, ys[i], r0, r0 * TILT, 0, Math.PI, 0, true);
        for (let j = 1; j <= 6; j++) {
          const s = i + j / 6;
          ctx.lineTo(cx + rAt(s), yAt(s));
        }
        ctx.ellipse(cx, ys[i + 1], r1, r1 * TILT, 0, 0, Math.PI, false);
        for (let j = 5; j >= 0; j--) {
          const s = i + j / 6;
          ctx.lineTo(cx - rAt(s), yAt(s));
        }
        ctx.closePath();
        const rm = (r0 + r1) / 2;
        const g = ctx.createLinearGradient(cx - rm, 0, cx + rm, 0);
        const c = STAGES[i].glow;
        const k = bodyA * (1 + pulses.current[i] * 0.9);
        g.addColorStop(0, hexA(c, 0.3 * k));
        g.addColorStop(0.17, hexA(c, 0.08 * k));
        g.addColorStop(0.5, hexA(c, 0.025 * k));
        g.addColorStop(0.83, hexA(c, 0.08 * k));
        g.addColorStop(1, hexA(c, 0.3 * k));
        ctx.fillStyle = g;
        ctx.fill();
      }
      // neck + spout
      const nr = rMin * 0.86;
      const g = ctx.createLinearGradient(cx - nr, 0, cx + nr, 0);
      g.addColorStop(0, hexA("#F2C14E", 0.4 * bodyA));
      g.addColorStop(0.5, hexA("#F2C14E", 0.08 * bodyA));
      g.addColorStop(1, hexA("#F2C14E", 0.4 * bodyA));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx - rs[5], ys[5]);
      ctx.lineTo(cx - nr, spoutY);
      ctx.ellipse(cx, spoutY, nr, nr * TILT, 0, Math.PI, 0, true);
      ctx.lineTo(cx + rs[5], ys[5]);
      ctx.closePath();
      ctx.fill();
    }

    drawFlow(true);

    /* ── rings: front halves + travelling beads ── */
    for (let i = 0; i < 6; i++) {
      const a = intro(i);
      if (a <= 0) continue;
      const y = ringY(i);
      const r = ringR(i);
      const c = STAGES[i].glow;
      const p = pulses.current[i];
      ctx.strokeStyle = hexA(c, (0.14 + p * 0.35) * a);
      ctx.lineWidth = 6 + p * 6;
      ctx.beginPath();
      ctx.ellipse(cx, y, r, r * TILT, 0, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = hexA(c, (0.85 + p * 0.15) * a);
      ctx.lineWidth = 1.5 + p * 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, y, r, r * TILT, 0, 0, Math.PI);
      ctx.stroke();
      // beads
      const n = Math.max(10, Math.round(r * 0.36));
      const spd = (i % 2 ? -1 : 1) * (0.22 + i * 0.03);
      const off = reduce ? i * 0.4 : t * spd;
      ctx.fillStyle = hexA(c, 0.95 * a);
      ctx.beginPath();
      for (let j = 0; j < n; j++) {
        const an = (j / n) * Math.PI * 2 + off;
        const sn = Math.sin(an);
        if (sn < 0) continue;
        const bx = cx + r * Math.cos(an);
        const by = y + r * TILT * sn;
        const bs = 1.4 + sn * 1.3;
        ctx.rect(bx - bs / 2, by - bs / 2, bs, bs);
      }
      ctx.fill();
      ctx.fillStyle = hexA(c, 0.32 * a);
      ctx.beginPath();
      for (let j = 0; j < n; j++) {
        const an = (j / n) * Math.PI * 2 + off;
        const sn = Math.sin(an);
        if (sn >= 0) continue;
        const bx = cx + r * Math.cos(an);
        const by = y + r * TILT * sn;
        ctx.rect(bx - 0.6, by - 0.6, 1.2, 1.2);
      }
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";

    /* ── silhouette edges ── */
    if (bodyA > 0) {
      const g = ctx.createLinearGradient(0, ys[0], 0, spoutY);
      g.addColorStop(0, hexA("#B4B5FD", 0.55 * bodyA));
      g.addColorStop(0.55, hexA("#6AB0FF", 0.45 * bodyA));
      g.addColorStop(1, hexA("#F2C14E", 0.7 * bodyA));
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.1;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        for (let j = 0; j <= 30; j++) {
          const s = (j / 30) * 5;
          const x = cx + side * rAt(s);
          const y = yAt(s);
          if (j) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.lineTo(cx + side * rMin * 0.86, spoutY);
        ctx.stroke();
      }
    }

    /* ── leader lines from the stage labels ── */
    ctx.setLineDash([1.5, 4]);
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const a = intro(i) * bodyA;
      if (a <= 0) continue;
      const x0 = G.labelX + G.labelW + 8;
      const x1 = cx - rs[i] - 7;
      if (x1 - x0 < 6) continue;
      const hl = hoverStage.current === i ? 1 : 0;
      ctx.strokeStyle = hexA(STAGES[i].glow, (0.38 + hl * 0.4) * a);
      ctx.beginPath();
      ctx.moveTo(x0, ys[i]);
      ctx.lineTo(x0 + (x1 - x0) * easeOutCubic(a), ys[i]);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {
      const a = intro(i) * bodyA;
      if (a <= 0) continue;
      ctx.fillStyle = hexA(STAGES[i].glow, 0.9 * a);
      ctx.beginPath();
      ctx.arc(cx - rs[i] - 4, ys[i], 2, 0, Math.PI * 2);
      ctx.fill();
    }

    /* ── moving tokens: drops, rushes, hops, shots ── */
    ctx.globalCompositeOperation = "lighter";
    const keep: Tok[] = [];
    for (const tk of toks.current) {
      if (tk.k === 0) {
        if (tk.s < 6) keep.push(tk);
        continue;
      }
      if (tk.k === 1) {
        tk.age += dt;
        tk.vy += 420 * dt;
        tk.x += tk.vx * dt;
        tk.y += tk.vy * dt;
        const life = 1 - tk.age / 1.05;
        if (life <= 0) continue;
        keep.push(tk);
        ctx.globalAlpha = life * 0.85;
        const sz = 8 * (0.6 + 0.4 * life);
        ctx.drawImage(tk.age < 0.22 ? SP.amber : SP.slate, tk.x - sz / 2, tk.y - sz / 2, sz, sz);
        continue;
      }
      if (tk.k === 3 || tk.k === 4) {
        const p = clamp01((t - tk.t0) / tk.dur);
        const q = easeInOutCubic(p);
        tk.s = tk.a + (tk.b - tk.a) * q;
        tk.th += dt * 9;
        tokPos(tk, tmp);
        tk.trail.push(tmp[0], tmp[1]);
        if (tk.trail.length > 28) tk.trail.splice(0, 2);
        const c = STAGES[stageOf(tk.s)].glow;
        drawTrail(tk.trail, c, 1);
        ctx.globalAlpha = 1;
        ctx.drawImage(SP.stage[stageOf(tk.s)], tmp[0] - 9, tmp[1] - 9, 18, 18);
        if (p >= 1) {
          if (tk.k === 3) shoot(tk, t);
          else {
            pulses.current[tk.b] = 1;
            tk.k = 0;
            tk.next = tk.b + 1;
            tk.f = 0.3 + rnd() * 0.5;
            tk.trail = [];
          }
        }
        keep.push(tk);
        continue;
      }
      // k === 2: shot along a quadratic arc into the quota ring
      const p = clamp01((t - tk.t0) / tk.dur);
      const q = easeInOutCubic(p);
      const u = 1 - q;
      const [x0, y0, x1, y1, x2, y2] = tk.p;
      const x = u * u * x0 + 2 * u * q * x1 + q * q * x2;
      const y = u * u * y0 + 2 * u * q * y1 + q * q * y2;
      tk.trail.push(x, y);
      if (tk.trail.length > 34) tk.trail.splice(0, 2);
      if (p < 1) {
        drawTrail(tk.trail, "#F2C14E", 1);
        ctx.globalAlpha = 1;
        const sz = tk.value ? 26 : 16;
        ctx.drawImage(SP.head, x - sz / 2, y - sz / 2, sz, sz);
        keep.push(tk);
      } else {
        // hit
        S.flash = Math.min(1, S.flash + (tk.value ? 0.9 : 0.35));
        pulses.current[5] = Math.max(pulses.current[5], tk.value ? 1 : 0.4);
        if (tk.value) S.inflight = Math.max(0, S.inflight - tk.value);
        const n = tk.value ? 10 : 4;
        for (let i = 0; i < n; i++) {
          const an = rnd() * Math.PI * 2;
          const v = 40 + rnd() * (tk.value ? 90 : 40);
          sparks.current.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, age: 0 });
        }
      }
    }
    toks.current = keep;
    ctx.globalAlpha = 1;

    function drawTrail(tr: number[], color: string, k: number) {
      const segs = tr.length / 2;
      for (let j = 1; j < segs; j++) {
        const f = j / segs;
        ctx.strokeStyle = hexA(color, f * f * 0.85 * k);
        ctx.lineWidth = 0.6 + f * 2.6;
        ctx.beginPath();
        ctx.moveTo(tr[(j - 1) * 2], tr[(j - 1) * 2 + 1]);
        ctx.lineTo(tr[j * 2], tr[j * 2 + 1]);
        ctx.stroke();
      }
    }

    /* ── quota ring ── */
    {
      const sweep = reduce ? 1 : easeOutCubic(clamp01((T - 0.16) / 0.7));
      const start = -Math.PI / 2;
      const lw = Math.max(7, qr * 0.12);
      ctx.globalCompositeOperation = "source-over";
      ctx.lineCap = "round";
      // inner disc
      const disc = ctx.createRadialGradient(qx, qy - qr * 0.3, 0, qx, qy, qr);
      disc.addColorStop(0, `rgba(215,38,61,${(0.12 + S.flash * 0.14) * sweep})`);
      disc.addColorStop(1, "rgba(215,38,61,0)");
      ctx.fillStyle = disc;
      ctx.beginPath();
      ctx.arc(qx, qy, qr - lw, 0, Math.PI * 2);
      ctx.fill();
      // track
      ctx.strokeStyle = "rgba(255,255,255,0.075)";
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(qx, qy, qr, start, start + Math.PI * 2 * sweep);
      ctx.stroke();
      // ticks
      const ticks = 72;
      ctx.lineCap = "butt";
      for (let j = 0; j < ticks; j++) {
        if (j / ticks > sweep) break;
        const an = start + (j / ticks) * Math.PI * 2;
        const lit = j / ticks < fill;
        const r1 = qr + lw * 0.5 + 5;
        const r2 = r1 + (j % 6 === 0 ? 6 : 3);
        ctx.strokeStyle = lit ? `rgba(246,211,122,${j % 6 === 0 ? 0.95 : 0.6})` : "rgba(255,255,255,0.14)";
        ctx.lineWidth = j % 6 === 0 ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(qx + Math.cos(an) * r1, qy + Math.sin(an) * r1);
        ctx.lineTo(qx + Math.cos(an) * r2, qy + Math.sin(an) * r2);
        ctx.stroke();
      }
      // commit ghost (dotted, inside)
      ctx.setLineDash([1.2, 4.5]);
      ctx.lineCap = "round";
      ctx.strokeStyle = `rgba(246,211,122,${0.5 * sweep})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(qx, qy, qr - lw - 5, start, start + Math.PI * 2 * Math.min(1, Lv.commitFrac) * sweep);
      ctx.stroke();
      ctx.setLineDash([]);
      // fill
      const f1 = Math.min(1, fill);
      if (f1 > 0.002) {
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = `rgba(215,38,61,${0.16 + S.flash * 0.18})`;
        ctx.lineWidth = lw * 2.6;
        ctx.beginPath();
        ctx.arc(qx, qy, qr, start, start + Math.PI * 2 * f1);
        ctx.stroke();
        ctx.globalCompositeOperation = "source-over";
        const cg = ctx.createConicGradient(start, qx, qy);
        cg.addColorStop(0, "#B01030");
        cg.addColorStop(Math.max(0.01, f1 * 0.6), "#D7263D");
        cg.addColorStop(Math.max(0.02, f1), "#F2C14E");
        cg.addColorStop(1, "#F2C14E");
        ctx.strokeStyle = cg;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.arc(qx, qy, qr, start, start + Math.PI * 2 * f1);
        ctx.stroke();
        if (fill > 1) {
          ctx.strokeStyle = "rgba(251,240,200,0.95)";
          ctx.lineWidth = lw * 0.45;
          ctx.beginPath();
          ctx.arc(qx, qy, qr, start, start + Math.PI * 2 * Math.min(1, fill - 1));
          ctx.stroke();
        }
        // head
        const ha = start + Math.PI * 2 * f1;
        const hs = lw * (3.2 + S.flash * 2.4);
        ctx.globalCompositeOperation = "lighter";
        ctx.drawImage(SP.head, qx + Math.cos(ha) * qr - hs / 2, qy + Math.sin(ha) * qr - hs / 2, hs, hs);
      }
      // quota notch at 12 o'clock
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = `rgba(255,255,255,${0.75 * sweep})`;
      ctx.beginPath();
      ctx.moveTo(qx, qy - qr - lw * 0.5 - 15);
      ctx.lineTo(qx - 3.5, qy - qr - lw * 0.5 - 21);
      ctx.lineTo(qx + 3.5, qy - qr - lw * 0.5 - 21);
      ctx.closePath();
      ctx.fill();
    }

    /* ── sparks ── */
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = "#FBE6A6";
    sparks.current = sparks.current.filter((s) => {
      s.age += dt;
      if (s.age > 0.55) return false;
      s.vx *= 1 - dt * 3;
      s.vy *= 1 - dt * 3;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      ctx.globalAlpha = 1 - s.age / 0.55;
      ctx.fillRect(s.x - 1.2, s.y - 1.2, 2.4, 2.4);
      return true;
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }, !reduce);

  // reduced motion: redraw when data changes
  useEffect(() => {
    if (reduce) redraw();
  }, [reduce, redraw, totals, quota, commitFrac, hover]);

  const G = geometry(size.w || 760, size.h || 352);
  const ready = size.w > 0;

  return (
    <div ref={wrapRef} className="absolute inset-0">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 block"
        role="img"
        aria-label={`Donor funnel: ${STAGES.map((s) => `${s.name} ${s.id === "prospect" ? leads : totals[s.id].count}`).join(", ")}. Cycle goal ring ${Math.round((totals.donated.value / quota) * 100)}% filled.`}
      />
      {ready ? (
        <>
          {/* stage labels */}
          {STAGES.map((s, i) => {
            const count = s.id === "prospect" ? leads : totals[s.id].count;
            const value = totals[s.id].value;
            const main = mode === "Count" || s.id === "prospect" ? count : value;
            const sub = s.id === "prospect" ? "new this cycle" : mode === "Count" ? moneyShort(value) : `${count} donor${count === 1 ? "" : "s"}`;
            return (
              <motion.div
                key={s.id}
                className="absolute z-[1] select-none"
                style={{ left: G.labelX, top: G.ys[i] - 19, width: G.labelW }}
                initial={reduce ? false : { opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ type: "spring", stiffness: 320, damping: 28, delay: delay + 0.12 + i * 0.06 }}
                onPointerEnter={() => {
                  hoverStage.current = i;
                  setHover(i);
                }}
                onPointerLeave={() => {
                  hoverStage.current = -1;
                  setHover(-1);
                }}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className={`flex items-center gap-1.5 text-[11.5px] font-medium transition-colors ${hover === i ? "text-white" : "text-white/65"}`}>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.glow, boxShadow: `0 0 8px ${s.glow}` }} />
                    {s.name}
                  </span>
                  <CountUp
                    value={main}
                    delay={delay + 0.2 + i * 0.06}
                    duration={1.1}
                    format={mode === "Count" || s.id === "prospect" ? undefined : moneyShort}
                    className="text-[15px] font-semibold tracking-[-0.01em] text-white"
                  />
                </div>
                <p className="tabular pl-3 text-[10.5px] text-white/40">{sub}</p>
              </motion.div>
            );
          })}

          {/* quota ring read-out — written by the canvas loop so it rolls in sync with the spring */}
          <div className="pointer-events-none absolute z-[1] -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: G.qx, top: G.qy }}>
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-white/45">Cycle goal</p>
            <p className={`tabular font-bold leading-none tracking-[-0.03em] text-white ${G.compact ? "text-[26px]" : "text-[38px]"}`}>
              <span ref={pctRef} suppressHydrationWarning>{reduce ? `${Math.round((totals.donated.value / quota) * 100)}%` : "0%"}</span>
            </p>
            <p className="tabular mt-1 text-[10.5px] text-white/55">
              <span ref={amtRef} className="font-semibold" style={{ color: "#F2C14E" }} suppressHydrationWarning>
                {reduce ? moneyShort(totals.donated.value) : "$0"}
              </span>{" "}
              of {moneyShort(quota)}
            </p>
          </div>
        </>
      ) : null}
    </div>
  );
}
