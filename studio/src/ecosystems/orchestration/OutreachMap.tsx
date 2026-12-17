"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck2, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BUSINESS, CITY_BY_ID, type CityId, type CityStats } from "./data";
import { hhmm, utcLabel } from "./format";
import { LAND_LAT0, LAND_LON0, LAND_ROWS, LAND_STEP } from "./land-dots";
import { useReducedMotion } from "./reduced-motion";
import { clamp01, easeOutBack, easeOutCubic, hexA, makeGlow, makeSprite, smooth, useAnimatedCanvas } from "./canvas";
import { simBus, simClock, simMinutes, useSimMinute, useSimPlaying, type SimEvent } from "./sim";

/* ─────────────────────────────────────────────────────────────
   Tuning — camera, sizes and timings of the map
   ───────────────────────────────────────────────────────────── */
const ELEV = 55; // camera elevation above the table, degrees (90 = straight down)
const PERSP = 0.86; // camera distance, in map widths — lower = stronger perspective
const LON_MID = -92; // longitude at the centre of the card (North America up front — NC + national book)
const BLEED = 1.16; // the near edge of the table runs past the card edges
const BEAM_H = 34; // send beam height, in degrees of map depth
const PIN_H = 9; // meeting pin stem height
const SWAY = { yaw: 1.1, tilt: 0.7, period: 23 }; // slow camera breathing (degrees, seconds)
const LIFE = { send: 2.0, open: 1.2, reply: 2.1 };

const LAT_TOP = LAND_LAT0 + LAND_STEP / 2;
const LAT_BOTTOM = LAND_LAT0 - LAND_ROWS.length * LAND_STEP + LAND_STEP / 2;
const LAT_MID = (LAT_TOP + LAT_BOTTOM) / 2;
const HALF_DEPTH = (LAT_TOP - LAT_BOTTOM) / 2;

const C = {
  dot: "#6E7BA0",
  lit: "#FBE2CE",
  coral: "#E0314D",
  coralSoft: "#F07A86",
  open: "#4C8DFF",
  grid: "#8794B0",
};

/** Lit-dot colours by band weight: coral at the edges of the business day → warm white at its centre. */
const LIT_RAMP = ["rgba(224,49,77,.34)", "rgba(230,70,90,.5)", "rgba(236,100,110,.64)", "rgba(244,150,150,.76)", "rgba(252,210,198,.86)", "rgba(254,236,228,.95)"];

export type MapPin = { id: string; city: CityId; title: string; sub: string };
export type Layer = "Sends" | "Opens" | "Replies" | "Meetings";
const LAYERS: { id: Layer; color: string; label: string }[] = [
  { id: "Sends", color: C.coralSoft, label: "Send" },
  { id: "Opens", color: C.open, label: "Open" },
  { id: "Replies", color: C.coral, label: "Reply" },
  { id: "Meetings", color: "#FFFFFF", label: "Meeting" },
];

/**
 * Read-only probe for the guided demo: where each city is on screen right now (the map keeps drawing; nothing here
 * changes app state). One map is mounted at a time.
 */
export const mapProbe = {
  pos: new Map<CityId, { x: number; y: number }>(),
  el: null as HTMLElement | null,
  screen(id: CityId) {
    const p = mapProbe.pos.get(id);
    const r = mapProbe.el?.getBoundingClientRect();
    return p && r ? { x: r.left + p.x, y: r.top + p.y } : null;
  },
};

/* ── land dots: built once from the generated lattice ───────── */
type Dot = { lon: number; lat: number; col: number; seed: number };
let DOTS: Dot[] | null = null;
function landDots() {
  if (DOTS) return DOTS;
  DOTS = [];
  LAND_ROWS.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row.charCodeAt(c) !== 35) continue; // "#"
      DOTS!.push({ lon: LAND_LON0 + c * LAND_STEP, lat: LAND_LAT0 - r * LAND_STEP, col: c, seed: ((c * 92821 + r * 68917) % 1000) / 1000 });
    }
  });
  return DOTS;
}
const COLS = LAND_ROWS[0].length;

/* ── geometry shared by the canvas and the DOM overlays ─────── */
type Geo = { compact: boolean; top: number; bottom: number; unit: number; D: number; cx: number; cy: number };
function geometry(w: number, h: number): Geo {
  const compact = w < 640;
  const top = compact ? 118 : 74;
  const bottom = h - (compact ? 112 : 62);
  const th = ((90 - ELEV) * Math.PI) / 180;
  const D = PERSP * 360;
  const sNear = D / (D - HALF_DEPTH * Math.sin(th));
  const sFar = D / (D + HALF_DEPTH * Math.sin(th));
  const headroom = compact ? 30 : 46;
  const unit = Math.max(0.6, Math.min(((w - 8) * BLEED) / (360 * sNear), (bottom - top - headroom) / (HALF_DEPTH * Math.cos(th) * (sNear + sFar))));
  const cx = w / 2;
  const cy = bottom - HALF_DEPTH * Math.cos(th) * sNear * unit;
  return { compact, top, bottom, unit, D, cx, cy };
}

/** Business-hours weight (0…1) at a longitude: local solar time between 08:00 and 18:00, soft edges. */
function bandAt(lon: number, utcMin: number) {
  const local = (((utcMin / 60 + lon / 15) % 24) + 24) % 24;
  const a = BUSINESS.start / 60;
  const b = BUSINESS.end / 60;
  return smooth(a - 0.45, a + 0.45, local) * (1 - smooth(b - 0.45, b + 0.45, local));
}
/** Longitude where local solar time equals `hour` right now, in [-180, 180). */
const lonOfLocal = (hour: number, utcMin: number) => ((((hour - utcMin / 60) * 15 + 180) % 360) + 360) % 360 - 180;

type Fx = { kind: "send" | "open" | "reply"; city: CityId; t0: number; seed: number };
type PinFx = { t0: number; intro: boolean };

type Props = {
  cities: CityStats[];
  pins: MapPin[];
  focus: string | null;
  quillActive: boolean;
  delay?: number;
  /** intro speed: 1 on first load, faster when the view is re-entered */
  pace?: number;
};

/**
 * Pitchlark's signature hero — the world as a dot-matrix table seen in perspective.
 * A business-hours band (08:00–18:00 local) sweeps east → west with the simulated clock and lights the dots it covers;
 * sends rise as beams from prospect cities, opens flash blue, replies ripple in coral and booked meetings plant pins.
 * Everything is drawn on one Canvas 2D with its own projection (no 3D or chart library).
 */
export function OutreachMap({ cities, pins, focus, quillActive, delay = 0, pace = 1 }: Props) {
  const reduce = !!useReducedMotion();
  const fx = useRef<Fx[]>([]);
  const pinFx = useRef<Map<string, PinFx>>(new Map());
  const proj = useRef<Map<CityId, { x: number; y: number }>>(new Map());
  const sway = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const sp = useRef<{ coral: HTMLCanvasElement; lit: HTMLCanvasElement; dim: HTMLCanvasElement; open: HTMLCanvasElement; white: HTMLCanvasElement; glowC: HTMLCanvasElement; glowV: HTMLCanvasElement } | null>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<CityId | null>(null);
  const hoverRef = useRef<CityId | null>(null);
  const [layers, setLayers] = useState<Record<Layer, boolean>>({ Sends: true, Opens: true, Replies: true, Meetings: true });
  const live = useRef({ cities, pins, focus, quillActive, layers });
  live.current = { cities, pins, focus, quillActive, layers };
  const startT = useRef(-1);

  // expose city positions to the guided demo (read-only)
  useEffect(() => {
    mapProbe.pos = proj.current;
    mapProbe.el = wrapRef.current;
    return () => {
      if (mapProbe.pos === proj.current) mapProbe.el = null;
    };
  });

  // simulated events → visual effects
  useEffect(() => {
    if (reduce) return;
    return simBus.on((e: SimEvent) => {
      if (e.kind === "book") return;
      if (!live.current.cities.some((c) => c.id === e.city)) return;
      fx.current.push({ kind: e.kind, city: e.city, t0: -1, seed: Math.random() });
      if (fx.current.length > 90) fx.current.splice(0, fx.current.length - 90);
    });
  }, [reduce]);

  // pins: the ones present on mount drop in with the intro, later bookings drop on their own
  const pinKey = pins.map((p) => p.id).join("|");
  const pinsSeen = useRef(false);
  useEffect(() => {
    const map = pinFx.current;
    for (const p of pins) if (!map.has(p.id)) map.set(p.id, { t0: -1, intro: !pinsSeen.current });
    pinsSeen.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinKey]);

  const { wrapRef, canvasRef, size, redraw } = useAnimatedCanvas((ctx, { w, h, t, dt }) => {
    if (startT.current < 0) startT.current = t;
    const T = reduce ? 99 : (t - startT.current - delay) * pace;
    const G = geometry(w, h);
    const L = live.current;
    const utc = simMinutes();
    if (!sp.current) {
      sp.current = {
        coral: makeSprite(C.coral, 48, 0.95),
        lit: makeSprite("#EE6A72", 40, 0.9),
        dim: makeSprite("#9C8FC0", 32, 0.5),
        open: makeSprite(C.open, 48, 0.95),
        white: makeSprite("#FCEAE2", 64, 1),
        glowC: makeGlow(C.coral, 160, 0.55),
        glowV: makeGlow("#8B5CF6", 160, 0.4),
      };
    }
    const SP = sp.current;

    /* camera: slow breathing + pointer parallax */
    const S = sway.current;
    S.x += (S.tx - S.x) * Math.min(1, dt * 3);
    S.y += (S.ty - S.y) * Math.min(1, dt * 3);
    const ph = reduce ? 0 : (t / SWAY.period) * Math.PI * 2;
    const yaw = ((Math.sin(ph) * SWAY.yaw + S.x * 1.6) * Math.PI) / 180;
    const th = ((90 - ELEV + Math.sin(ph * 0.7) * SWAY.tilt + S.y * 1.2) * Math.PI) / 180;
    const sinT = Math.sin(th);
    const cosT = Math.cos(th);
    const cy0 = Math.cos(yaw);
    const sy0 = Math.sin(yaw);
    const { unit, D, cx, cy } = G;
    const out = { x: 0, y: 0, s: 1 };
    /** (lon, lat, height above the table) → screen; height is in degrees of map depth. */
    const P = (lon: number, lat: number, hgt = 0) => {
      let dl = lon - LON_MID;
      if (dl > 180) dl -= 360;
      if (dl < -180) dl += 360;
      const py = lat - LAT_MID;
      const X = dl * cy0 - py * sy0;
      const Yp = dl * sy0 + py * cy0;
      const Y = Yp * cosT + hgt * sinT;
      const Z = Yp * sinT - hgt * cosT;
      const s = D / (D + Z);
      out.x = cx + X * s * unit;
      out.y = cy - Y * s * unit;
      out.s = s;
      return out;
    };

    const tableA = reduce ? 1 : easeOutCubic(clamp01((T - 0.05) / 0.6));
    const bandIn = reduce ? 1 : easeOutCubic(clamp01((T - 0.7) / 0.8));

    /* ── horizon: a soft violet / coral glow behind the far rim ── */
    if (tableA > 0) {
      const far = P(LON_MID, LAT_TOP);
      const fx0 = far.x, fy0 = far.y;
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.5 * tableA;
      ctx.drawImage(SP.glowV, fx0 - w * 0.55, fy0 - 70, w * 1.1, 150);
      ctx.globalAlpha = 0.22 * tableA * bandIn;
      const bandMid = P(lonOfLocal(13, utc), LAT_TOP);
      ctx.drawImage(SP.glowC, bandMid.x - w * 0.3, bandMid.y - 60, w * 0.6, 120);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }

    /* ── table: faint surface, rim and graticule ── */
    if (tableA > 0) {
      const corners = [
        [-180 + LON_MID + 0.01, LAT_TOP],
        [180 + LON_MID - 0.01, LAT_TOP],
        [180 + LON_MID - 0.01, LAT_BOTTOM],
        [-180 + LON_MID + 0.01, LAT_BOTTOM],
      ].map(([lo, la]) => {
        const p = P(lo, la);
        return [p.x, p.y];
      });
      const g = ctx.createLinearGradient(0, corners[0][1], 0, corners[2][1]);
      g.addColorStop(0, `rgba(255,255,255,${0.012 * tableA})`);
      g.addColorStop(1, `rgba(255,255,255,${0.045 * tableA})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      corners.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
      // slab: the near side of the table has a little thickness
      {
        const a = P(-180 + LON_MID + 0.01, LAT_BOTTOM, -2.4);
        const ax = a.x, ay = a.y;
        const b = P(180 + LON_MID - 0.01, LAT_BOTTOM, -2.4);
        const sg = ctx.createLinearGradient(0, corners[3][1], 0, Math.max(ay, b.y));
        sg.addColorStop(0, `rgba(246,158,156,${0.13 * tableA})`);
        sg.addColorStop(1, "rgba(246,158,156,0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(corners[3][0], corners[3][1]);
        ctx.lineTo(corners[2][0], corners[2][1]);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(ax, ay);
        ctx.closePath();
        ctx.fill();
      }
      // near rim highlight
      const rim = ctx.createLinearGradient(corners[3][0], 0, corners[2][0], 0);
      rim.addColorStop(0, "rgba(240,126,134,0)");
      rim.addColorStop(0.5, `rgba(250,192,182,${0.35 * tableA})`);
      rim.addColorStop(1, "rgba(240,126,134,0)");
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(corners[3][0], corners[3][1]);
      ctx.lineTo(corners[2][0], corners[2][1]);
      ctx.stroke();

      // graticule: every 30°, dotted
      ctx.setLineDash([1, 5]);
      ctx.lineWidth = 1;
      for (let la = -30; la <= 60; la += 30) {
        ctx.strokeStyle = hexA(C.grid, (la === 0 ? 0.2 : 0.09) * tableA);
        ctx.beginPath();
        for (let lo = -180; lo <= 180; lo += 10) {
          const p = P(lo + LON_MID, la);
          if (lo === -180) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = hexA(C.grid, 0.08 * tableA);
      for (let lo = -180; lo <= 180; lo += 30) {
        const a = P(lo, LAT_TOP);
        const ax = a.x;
        const ay = a.y;
        const b = P(lo, LAT_BOTTOM);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    /* ── business-hours band: light on the table, edges, labels ── */
    const bandCol = new Float32Array(COLS);
    for (let c = 0; c < COLS; c++) {
      const lon = LAND_LON0 + c * LAND_STEP;
      // the band grows in from the east during the intro
      const reveal = reduce ? 1 : clamp01((bandIn * 1.5 - (180 - lon) / 360) * 2.5);
      bandCol[c] = bandAt(lon, utc) * reveal;
    }
    if (bandIn > 0) {
      ctx.globalCompositeOperation = "lighter";
      const STRIP = 4;
      for (let lo = -180; lo < 180; lo += STRIP) {
        const k = bandAt(lo + STRIP / 2, utc) * bandIn;
        if (k < 0.01) continue;
        const a = P(lo, LAT_TOP);
        const ax = a.x, ay = a.y;
        const b = P(lo + STRIP + 0.15, LAT_TOP);
        const bx = b.x, by = b.y;
        const c2 = P(lo + STRIP + 0.15, LAT_BOTTOM);
        const cx2 = c2.x, cy2 = c2.y;
        const d = P(lo, LAT_BOTTOM);
        if (Math.abs(bx - ax) > w * 0.5) continue; // wraps behind the seam
        const g = ctx.createLinearGradient(0, ay, 0, d.y);
        g.addColorStop(0, `rgba(224,49,77,${0.03 * k})`);
        g.addColorStop(1, `rgba(230,70,90,${0.13 * k})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.lineTo(cx2, cy2);
        ctx.lineTo(d.x, d.y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      // edges: 08:00 opens (west), 18:00 closes (east)
      for (const [hour] of [[BUSINESS.start / 60], [BUSINESS.end / 60]]) {
        const lo = lonOfLocal(hour, utc);
        const a = P(lo, LAT_TOP);
        const ax = a.x, ay = a.y;
        const b = P(lo, LAT_BOTTOM);
        const g = ctx.createLinearGradient(0, ay, 0, b.y);
        g.addColorStop(0, `rgba(240,126,134,${0.05 * bandIn})`);
        g.addColorStop(1, `rgba(246,158,156,${0.6 * bandIn})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      // "08:00 opens" / "18:00 closes" written on the table, just inside the near rim
      ctx.font = `500 ${G.compact ? 9 : 10}px "Spline Sans Mono", ui-monospace, monospace`;
      ctx.textBaseline = "alphabetic";
      for (const [hour, text, side] of [
        [BUSINESS.start / 60, "08:00 opens", 1],
        [BUSINESS.end / 60, "18:00 closes", -1],
      ] as const) {
        const lo = lonOfLocal(hour, utc);
        const q = P(lo, LAT_BOTTOM + 1.2);
        if (q.x < 40 || q.x > w - 40) continue;
        ctx.textAlign = side > 0 ? "left" : "right";
        ctx.fillStyle = `rgba(22,19,29,${0.75 * bandIn})`;
        ctx.fillText(text, q.x + side * 6 + 1, q.y - 4 + 1);
        ctx.fillStyle = `rgba(248,172,168,${0.95 * bandIn})`;
        ctx.fillText(text, q.x + side * 6, q.y - 4);
      }
    }

    /* ── land dots ── */
    const dots = landDots();
    const n = dots.length;
    // three passes: dim base (2 depth buckets) → lit overlay (6 alpha buckets)
    const base: Path2D[] = [new Path2D(), new Path2D()];
    const lit: Path2D[] = Array.from({ length: 6 }, () => new Path2D());
    const r0 = Math.max(0.55, unit * 0.52);
    for (let i = 0; i < n; i++) {
      const d = dots[i];
      // intro: dots rise from the table, sweeping in from the near edge
      let a = 1;
      let lift = 0;
      if (!reduce) {
        const near = (d.lat - LAT_BOTTOM) / (LAT_TOP - LAT_BOTTOM);
        const k = clamp01((T - 0.1 - near * 0.45 - d.seed * 0.2) / 0.4);
        if (k <= 0) continue;
        a = k;
        lift = (1 - easeOutCubic(k)) * 6;
      }
      const p = P(d.lon, d.lat, lift);
      const r = r0 * p.s * (0.55 + 0.45 * a);
      const b = bandCol[d.col];
      (p.s > 1 ? base[1] : base[0]).moveTo(p.x + r, p.y);
      (p.s > 1 ? base[1] : base[0]).arc(p.x, p.y, r, 0, Math.PI * 2);
      if (b > 0.04) {
        const k = Math.min(5, Math.floor(b * a * 6));
        lit[k].moveTo(p.x + r * 1.05, p.y);
        lit[k].arc(p.x, p.y, r * 1.05, 0, Math.PI * 2);
      }
    }
    ctx.fillStyle = hexA(C.dot, 0.24);
    ctx.fill(base[0]);
    ctx.fillStyle = hexA(C.dot, 0.4);
    ctx.fill(base[1]);
    // band edges glow coral, the middle of the working day runs warm white
    for (let k = 0; k < 6; k++) {
      ctx.fillStyle = LIT_RAMP[k];
      ctx.fill(lit[k]);
    }

    /* ── cities ── */
    const cityA = (i: number) => (reduce ? 1 : clamp01((T - 0.85 - i * 0.02) / 0.3));
    const P2 = proj.current;
    P2.clear();
    ctx.globalCompositeOperation = "lighter";
    L.cities.forEach((c, i) => {
      const a = cityA(i);
      const p = P(c.lon, c.lat);
      P2.set(c.id, { x: p.x, y: p.y });
      if (a <= 0) return;
      const inWin = c.inWindow;
      const sz = (10 + Math.sqrt(c.prospects) * 2.1) * p.s * (0.4 + 0.6 * easeOutBack(a));
      const hov = hoverRef.current === c.id;
      if (inWin) {
        ctx.globalAlpha = 0.35 * a;
        ctx.drawImage(SP.glowC, p.x - sz * 1.4, p.y - sz * 0.9, sz * 2.8, sz * 1.8);
      }
      ctx.globalAlpha = a * (inWin ? 1 : 0.75);
      const s2 = sz * (hov ? 1.35 : 1);
      ctx.drawImage(inWin ? SP.coral : SP.dim, p.x - s2 / 2, p.y - s2 / 2, s2, s2);
      ctx.globalAlpha = 1;
    });
    ctx.globalCompositeOperation = "source-over";
    // rings on the table under each city
    L.cities.forEach((c, i) => {
      const a = cityA(i);
      if (a <= 0) return;
      const hov = hoverRef.current === c.id;
      ring(c.lon, c.lat, hov ? 3.2 : 2.1, c.inWindow ? hexA(C.coralSoft, (hov ? 0.9 : 0.45) * a) : hexA(C.grid, (hov ? 0.7 : 0.25) * a), hov ? 1.3 : 1);
    });

    function ring(lon: number, lat: number, rad: number, style: string, lw: number) {
      ctx.strokeStyle = style;
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (let k = 0; k <= 28; k++) {
        const an = (k / 28) * Math.PI * 2;
        const q = P(lon + Math.cos(an) * rad * 1.15, lat + Math.sin(an) * rad);
        if (k) ctx.lineTo(q.x, q.y);
        else ctx.moveTo(q.x, q.y);
      }
      ctx.stroke();
    }

    /* ── effects: beams (sends), flashes (opens), ripples (replies) ── */
    const keep: Fx[] = [];
    ctx.globalCompositeOperation = "lighter";
    for (const f of fx.current) {
      if (f.t0 < 0) f.t0 = t;
      const age = t - f.t0;
      const c = CITY_BY_ID[f.city];
      if (f.kind === "send") {
        if (age > LIFE.send) continue;
        keep.push(f);
        if (!L.layers.Sends) continue;
        const jl = (f.seed - 0.5) * 1.6;
        const base0 = P(c.lon + jl, c.lat + (f.seed - 0.5));
        const bx = base0.x, by = base0.y, bs = base0.s;
        const rise = easeOutCubic(clamp01(age / 0.5));
        const fade = 1 - clamp01((age - 0.5) / (LIFE.send - 0.5));
        const top = P(c.lon + jl, c.lat + (f.seed - 0.5), BEAM_H * (0.75 + f.seed * 0.5) * rise);
        const g = ctx.createLinearGradient(bx, by, top.x, top.y);
        g.addColorStop(0, `rgba(255,240,232,${fade})`);
        g.addColorStop(0.3, `rgba(238,108,116,${0.8 * fade})`);
        g.addColorStop(1, "rgba(224,49,77,0)");
        ctx.strokeStyle = g;
        ctx.lineWidth = 2.4 * bs;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(top.x, top.y);
        ctx.stroke();
        ctx.lineWidth = 9 * bs;
        ctx.globalAlpha = 0.26 * fade;
        ctx.stroke();
        ctx.globalAlpha = 1;
        // travelling head
        if (age < 0.6) {
          const hs = 16 * bs * (1 - age / 0.6 * 0.5);
          ctx.globalAlpha = 1 - age / 0.6;
          ctx.drawImage(SP.white, top.x - hs / 2, top.y - hs / 2, hs, hs);
          ctx.globalAlpha = 1;
        }
        // base splash
        const sp2 = clamp01(age / 0.7);
        if (sp2 < 1) ring(c.lon + jl, c.lat + (f.seed - 0.5), 0.6 + sp2 * 2.4, `rgba(240,126,134,${0.7 * (1 - sp2)})`, 1);
      } else if (f.kind === "open") {
        if (age > LIFE.open) continue;
        keep.push(f);
        if (!L.layers.Opens) continue;
        const p = P(c.lon, c.lat);
        const k = 1 - age / LIFE.open;
        const sz = (26 + 16 * (1 - k)) * p.s;
        ctx.globalAlpha = k;
        ctx.drawImage(SP.open, p.x - sz / 2, p.y - sz / 2, sz, sz);
        ctx.globalAlpha = 1;
      } else {
        if (age > LIFE.reply) continue;
        keep.push(f);
        if (!L.layers.Replies) continue;
        for (let k = 0; k < 3; k++) {
          const q = clamp01((age - k * 0.22) / 1.5);
          if (q <= 0 || q >= 1) continue;
          ring(c.lon, c.lat, 0.8 + easeOutCubic(q) * 9, `rgba(224,49,77,${(1 - q) * 0.9})`, 1.6 - q);
        }
        const p = P(c.lon, c.lat);
        const kk = clamp01(1 - age / 0.9);
        if (kk > 0) {
          const sz = 34 * p.s;
          ctx.globalAlpha = kk;
          ctx.drawImage(SP.coral, p.x - sz / 2, p.y - sz / 2, sz, sz);
          ctx.globalAlpha = 1;
        }
      }
    }
    fx.current = keep;
    ctx.globalCompositeOperation = "source-over";

    /* ── meeting pins ── */
    const byCity = new Map<CityId, MapPin[]>();
    for (const p of L.pins) byCity.set(p.city, [...(byCity.get(p.city) ?? []), p]);
    const PIN_T0 = 1.0;
    let idx = 0;
    let focusPos: { x: number; y: number; a: number } | null = null;
    if (L.layers.Meetings) {
      for (const [cityId, list] of byCity) {
        const c = CITY_BY_ID[cityId];
        const isFocus = list.some((p) => p.id === L.focus);
        // intro pins drop one after another; a pin booked later drops on its own (and re-drops its city)
        let k = 1;
        if (!reduce) {
          for (const p of list) {
            const s = pinFx.current.get(p.id);
            if (!s) continue;
            if (s.intro) k = Math.min(k, clamp01((T - PIN_T0 - idx * 0.025) / 0.45));
            else {
              if (s.t0 < 0) s.t0 = t;
              k = Math.min(k, clamp01((t - s.t0) / 0.75));
            }
          }
        }
        idx++;
        if (k <= 0) continue;
        const drop = easeOutBack(k);
        const hgt = PIN_H * (isFocus ? 1.3 : 1) * (0.2 + 0.8 * Math.max(0, drop)) + (1 - easeOutCubic(k)) * 14;
        // base rings (drawn first: ring() reuses the projection scratch object)
        const pulse = reduce ? 0.4 : (t * 0.55 + idx * 0.21) % 1;
        ring(c.lon, c.lat, 1.4 + pulse * (isFocus ? 4.4 : 2.6), `rgba(224,49,77,${(1 - pulse) * 0.75 * k})`, 1.2);
        ring(c.lon, c.lat, 1.3, `rgba(240,126,134,${0.9 * k})`, 1.2);
        const b = P(c.lon, c.lat);
        const bx = b.x, by = b.y, bs = b.s;
        const tp = P(c.lon, c.lat, hgt);
        const tx = tp.x, ty = tp.y;
        // stem
        const sg = ctx.createLinearGradient(bx, by, tx, ty);
        sg.addColorStop(0, `rgba(240,126,134,${0.2 * k})`);
        sg.addColorStop(1, `rgba(253,230,222,${0.95 * k})`);
        ctx.strokeStyle = sg;
        ctx.lineWidth = 1.4 * bs;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        // head
        const hr = (isFocus ? 5.4 : 4) * bs;
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = (isFocus ? 0.85 : 0.6) * k;
        ctx.drawImage(SP.glowC, tx - hr * 5, ty - hr * 5, hr * 10, hr * 10);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
        const hg = ctx.createRadialGradient(tx - hr * 0.35, ty - hr * 0.4, 0, tx, ty, hr);
        hg.addColorStop(0, `rgba(255,240,233,${k})`);
        hg.addColorStop(0.45, `rgba(230,70,90,${k})`);
        hg.addColorStop(1, `rgba(200,52,24,${k})`);
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(tx, ty, hr, 0, Math.PI * 2);
        ctx.fill();
        if (list.length > 1 && !isFocus) {
          ctx.fillStyle = `rgba(255,255,255,${0.85 * k})`;
          ctx.font = `500 ${Math.max(8, Math.round(8.5 * bs))}px "Spline Sans Mono", ui-monospace, monospace`;
          ctx.textAlign = "center";
          ctx.fillText(String(list.length), tx, ty - hr - 3);
        }
        if (isFocus) focusPos = { x: tx, y: ty - hr, a: reduce ? 1 : clamp01((k - 0.55) / 0.45) };
      }
    }

    /* ── DOM overlays follow the projection ── */
    const lab = labelRef.current;
    if (lab) {
      if (focusPos) {
        const fp = focusPos as { x: number; y: number; a: number };
        lab.style.opacity = String(fp.a);
        lab.style.transform = `translate(${fp.x.toFixed(1)}px, ${(fp.y - 10 - (1 - fp.a) * 6).toFixed(1)}px) translate(-50%, -100%)`;
      } else lab.style.opacity = "0";
    }
    const tip = tipRef.current;
    if (tip && hoverRef.current) {
      const q = P2.get(hoverRef.current);
      if (q) tip.style.transform = `translate(${q.x.toFixed(1)}px, ${(q.y + 16).toFixed(1)}px) translate(-50%, 0)`;
    }
  }, !reduce);

  // reduced motion: redraw on data / clock changes
  const minute = useSimMinute();
  useEffect(() => {
    if (reduce) redraw();
  }, [reduce, redraw, cities, pins, focus, minute, hover, layers]);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    sway.current.tx = (x / r.width - 0.5) * 2;
    sway.current.ty = (y / r.height - 0.5) * 2;
    let best: CityId | null = null;
    let bd = 15 * 15;
    for (const [id, p] of proj.current) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bd) {
        bd = d;
        best = id;
      }
    }
    if (best !== hoverRef.current) {
      hoverRef.current = best;
      setHover(best);
    }
  };
  const onLeave = () => {
    sway.current.tx = 0;
    sway.current.ty = 0;
    hoverRef.current = null;
    setHover(null);
  };

  const hovered = hover ? cities.find((c) => c.id === hover) : null;
  const focusPin = pins.find((p) => p.id === focus) ?? null;
  const ready = size.w > 0;
  const inWindow = cities.filter((c) => c.inWindow);

  return (
    <div ref={wrapRef} data-demo="map" className="absolute inset-0" onPointerMove={onMove} onPointerLeave={onLeave}>
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 block ${hover ? "cursor-pointer" : ""}`}
        role="img"
        aria-label={`World map of prospect cities. ${inWindow.length} of ${cities.length} cities are inside business hours (${inWindow.map((c) => c.name).join(", ")}). ${pins.length} meetings booked this week.`}
      />
      {ready ? (
        <>
          {/* booked meeting label card */}
          <div ref={labelRef} className="pointer-events-none absolute left-0 top-0 z-[2] opacity-0" aria-live="polite">
            <AnimatePresence mode="popLayout">
              {focusPin ? (
                <motion.div
                  key={focusPin.id}
                  initial={reduce ? false : { y: 8, scale: 0.9, opacity: 0 }}
                  animate={{ y: 0, scale: 1, opacity: 1 }}
                  exit={{ y: -6, opacity: 0, transition: { duration: 0.15 } }}
                  transition={{ type: "spring", stiffness: 420, damping: 26 }}
                  className="flex items-center gap-2 whitespace-nowrap rounded-[11px] bg-white py-1.5 pl-1.5 pr-2.5 shadow-[0_14px_30px_-10px_rgba(0,0,0,.65)]"
                >
                  <span className="grid h-6 w-6 place-items-center rounded-[8px] bg-[color:var(--ac)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.35)]">
                    <CalendarCheck2 size={13} strokeWidth={2.4} />
                  </span>
                  <span className="leading-tight">
                    <span className="block text-[9.5px] font-semibold uppercase tracking-[0.1em] text-[color:var(--ac)]">Meeting booked</span>
                    <span className="block text-[11.5px] font-semibold">
                      {focusPin.title} <span className="font-normal text-muted">· {focusPin.sub}</span>
                    </span>
                  </span>
                  <span className="absolute -bottom-[5px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 bg-white" />
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>

          {/* hover tooltip */}
          <div ref={tipRef} className="pointer-events-none absolute left-0 top-0 z-[3]">
            {hovered ? (
              <div className="plum-chip min-w-[176px] rounded-[12px] px-3 py-2 text-[11px] text-white/70">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[12.5px] font-semibold text-white">{hovered.name}</span>
                  <span className={`rounded-full px-1.5 py-px text-[9.5px] font-semibold ${hovered.inWindow ? "bg-[rgba(224,49,77,0.2)] text-[#F6A6A6]" : "bg-white/10 text-white/50"}`}>{hovered.inWindow ? "In window" : "Outside hours"}</span>
                </div>
                <p className="tabular mt-0.5 font-mono text-[10.5px] text-white/50">
                  {hhmm(hovered.local)} local · {utcLabel(hovered.utc)}
                </p>
                <div className="mt-1.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-1.5">
                  <Stat k="Prospects" v={hovered.prospects} />
                  <Stat k="Sent" v={hovered.sent} />
                  <Stat k="Replied" v={hovered.replied} accent />
                </div>
              </div>
            ) : null}
          </div>

          {/* legend — also toggles the layers */}
          <div className="absolute right-4 top-[112px] z-[2] flex flex-wrap justify-end gap-1 sm:top-[50px] lg:right-5 lg:top-[54px]" role="group" aria-label="Map layers">
            {LAYERS.map((l) => {
              const on = layers[l.id];
              return (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={on}
                  aria-label={`Show ${l.id.toLowerCase()} on the map`}
                  onClick={() => setLayers((s) => ({ ...s, [l.id]: !s[l.id] }))}
                  className={`focus-ring flex items-center gap-1.5 rounded-full px-2 py-[3px] text-[10.5px] font-medium transition ${on ? "bg-white/[0.07] text-white/80 ring-1 ring-inset ring-white/10" : "text-white/35 line-through decoration-white/30 ring-1 ring-inset ring-white/5"}`}
                >
                  <LegendGlyph id={l.id} color={l.color} />
                  {l.label}
                </button>
              );
            })}
          </div>

          {/* bottom bar: what the band means + the simulated clock */}
          <div className="absolute inset-x-4 bottom-3 z-[2] flex items-end justify-between gap-4 lg:inset-x-5 lg:bottom-3.5">
            <p className="hidden min-w-0 items-center gap-2 text-[10.5px] leading-tight text-white/50 sm:flex">
              <span className="h-2.5 w-6 shrink-0 rounded-[3px] bg-[linear-gradient(90deg,rgba(224,49,77,.2),rgba(252,210,198,.85),rgba(224,49,77,.2))]" />
              <span className="min-w-0">
                <span className="block font-medium text-white/75">Business hours band</span>
                <span className="block truncate">08:00–18:00 local · lit dots are reachable now</span>
              </span>
            </p>
            <ClockBar quillActive={quillActive} inWindow={inWindow.length} />
          </div>
        </>
      ) : null}
    </div>
  );
}

function Stat({ k, v, accent = false }: { k: string; v: number; accent?: boolean }) {
  return (
    <span>
      <span className="block text-[9.5px] text-white/45">{k}</span>
      <span className={`tabular block font-mono text-[12px] font-medium ${accent ? "text-[#F0869A]" : "text-white"}`}>{v}</span>
    </span>
  );
}

function LegendGlyph({ id, color }: { id: Layer; color: string }) {
  if (id === "Sends") return <span className="h-3 w-[2px] rounded-full" style={{ background: `linear-gradient(0deg, #FBE2CE, ${color}00)` }} />;
  if (id === "Replies") return <span className="h-2.5 w-2.5 rounded-full border" style={{ borderColor: color, boxShadow: `0 0 0 2px ${color}33` }} />;
  if (id === "Meetings") return <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--ac)] ring-2 ring-[rgba(224,49,77,0.3)]" />;
  return <span className="h-2 w-2 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />;
}

/** Simulated clock: play / pause and a scrubber across the UTC day. */
function ClockBar({ quillActive, inWindow }: { quillActive: boolean; inWindow: number }) {
  const minute = useSimMinute();
  const playing = useSimPlaying();
  const ticks = useMemo(() => [0, 6, 12, 18, 24], []);
  return (
    <div className="flex shrink-0 items-center gap-3">
      <button
        type="button"
        onClick={() => (playing ? simClock.pause() : simClock.play())}
        aria-label={playing ? "Pause the simulated clock" : "Play the simulated clock"}
        className="focus-ring plum-glass grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/85 transition hover:text-white"
      >
        {playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" className="translate-x-px" />}
      </button>
      <div className="leading-tight">
        <p className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-white/45">Simulated clock</p>
        <p className="tabular font-mono text-[13px] font-medium text-white">
          {hhmm(minute)} <span className="text-white/45">UTC</span>
        </p>
      </div>
      <div className="relative hidden w-[130px] sm:block min-[1360px]:w-[170px] min-[1700px]:w-[210px]">
        <div className="pointer-events-none absolute inset-x-0 top-[10px] h-[2px] rounded-full bg-white/12" />
        <div className="pointer-events-none absolute top-[10px] h-[2px] rounded-full bg-[color:var(--ac)]" style={{ width: `${(minute / 1440) * 100}%` }} />
        <input
          type="range"
          min={0}
          max={1439}
          step={1}
          value={minute}
          onChange={(e) => simClock.set(Number(e.target.value))}
          aria-label="Simulated clock (UTC)"
          data-demo="scrubber"
          aria-valuetext={`${hhmm(minute)} UTC, ${inWindow} cities in business hours${quillActive ? "" : ", Quill paused"}`}
          className="scrubber relative block w-full"
        />
        <div className="pointer-events-none mt-0.5 flex justify-between font-mono text-[8.5px] text-white/35">
          {ticks.map((t) => (
            <span key={t}>{String(t).padStart(2, "0")}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
