"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CH, type ChannelId } from "./data";
import { clamp01, easeInOutCubic, easeOutCubic, hex, lerp, useCanvasLoop } from "./canvas";
import { moneyShort, pct, roasFmt } from "./format";
import { useReducedMotion } from "./reduced-motion";
import { plateGeo } from "./plate/geometry";
import { PlateRenderer, satOf, scaleStep, type BandState, type LabelPos } from "./plate/render";

/** One channel as the plate shows it: `share` of the ruler (spend or revenue share), `on` = not filtered out. */
export type PlateBand = { id: ChannelId; share: number; on: boolean; roas: number; value: number };

type Props = {
  bands: PlateBand[];
  /** what 100 % of the ruler is worth, in dollars (spend or revenue, see `mode`) */
  total: number;
  mode: "Spend" | "Revenue";
  beamText: string;
  /** seconds before the entrance starts */
  delay?: number;
  /** entrance speed: 1 on first load (≈2 s), faster when the view is reopened */
  speed?: number;
  label: string;
};

type Tw = { from: number; to: number; t0: number; dur: number; delay: number; ease: (x: number) => number };
const tw = (v: number): Tw => ({ from: v, to: v, t0: 0, dur: 0, delay: 0, ease: easeOutCubic });
const at = (x: Tw, t: number) => (x.dur <= 0 ? x.to : lerp(x.from, x.to, x.ease(clamp01((t - x.t0 - x.delay) / x.dur))));
function retarget(x: Tw, to: number, t: number, dur: number, ease: (k: number) => number, delay = 0) {
  if (x.to === to) return 0;
  x.from = at(x, t);
  x.to = to;
  x.t0 = t;
  x.dur = dur;
  x.delay = delay;
  x.ease = ease;
  return t + delay + dur;
}

/**
 * Beamline's signature hero: an optics bench drawn as a textbook plate (one Canvas 2D, one rAF loop that only paints
 * while something moves). A collimator sends the 30-day budget as a thin white beam into a glass prism; the dispersed light
 * lands on a graduated screen as four contiguous bands — band height = the channel's share, saturation = its ROAS.
 * Reallocating re-proportions the bands, a filtered channel is closed by a slit shutter, Spend / Revenue rescales the ruler.
 */
export function Plate({ bands, total, mode, beamText, delay = 0, speed = 1, label }: Props) {
  const reduce = !!useReducedMotion();
  const renderer = useMemo(() => new PlateRenderer(), []);
  const props = useRef({ bands, total, mode, beamText });
  props.current = { bands, total, mode, beamText };
  const st = useRef({
    share: {} as Record<string, Tw>,
    p: {} as Record<string, Tw>,
    open: {} as Record<string, Tw>,
    sat: {} as Record<string, Tw>,
    hl: {} as Record<string, number>,
    busy: 0,
    sig: "",
    fonts: false,
  });
  const hover = useRef<ChannelId | null>(null);
  const [hovered, setHovered] = useState<ChannelId | null>(null);
  const labelEls = useRef<Record<string, HTMLDivElement | null>>({});
  // a channel being shuttered keeps its last figures while its label fades out
  const lastOn = useRef<Partial<Record<ChannelId, PlateBand>>>({});
  for (const b of bands) if (b.on) lastOn.current[b.id] = b;

  const { wrapRef, canvasRef, size, redraw } = useCanvasLoop((ctx, { w, h, dpr, t, dt, resized }) => {
    const S = st.current;
    const Pr = props.current;
    const T = reduce ? 99 : (t - delay) * speed;

    /* ── follow the data ── */
    const first = !S.share[Pr.bands[0].id];
    let moved = 0;
    for (const b of Pr.bands) {
      if (first) {
        S.share[b.id] = tw(b.share);
        S.p[b.id] = tw(b.on ? 1 : 0);
        S.open[b.id] = tw(b.on ? 1 : 0);
        S.sat[b.id] = tw(satOf(b.roas));
        S.hl[b.id] = 0;
      }
      if (b.on) moved += Math.abs(b.share - at(S.share[b.id], t));
    }
    // a jump (preset, optimizer preview, filter, Spend ↔ Revenue) glides; dragging a divider follows closely
    const big = moved > 0.04;
    for (const b of Pr.bands) {
      const end = reduce
        ? (Object.assign(S.share[b.id], tw(b.share)), Object.assign(S.p[b.id], tw(b.on ? 1 : 0)), Object.assign(S.open[b.id], tw(b.on ? 1 : 0)), Object.assign(S.sat[b.id], tw(satOf(b.roas))), 0)
        : Math.max(
            // a filtered channel keeps its last share while the shutter closes and the band collapses (p → 0)
            b.on ? retarget(S.share[b.id], b.share, t, big ? 0.85 : 0.2, big ? easeInOutCubic : easeOutCubic) : 0,
            // closing: the shutter shuts first, then the band collapses · opening: the band grows, then the shutter opens
            retarget(S.open[b.id], b.on ? 1 : 0, t, 0.36, easeInOutCubic, b.on ? 0.5 : 0),
            retarget(S.p[b.id], b.on ? 1 : 0, t, 0.5, easeInOutCubic, b.on ? 0 : 0.38),
            retarget(S.sat[b.id], satOf(b.roas), t, 0.85, easeInOutCubic),
          );
      if (end) S.busy = Math.max(S.busy, end + 0.05);
    }
    // hover emphasis
    for (const b of Pr.bands) {
      const target = hover.current === null ? 0 : hover.current === b.id ? 1 : -1;
      const cur = S.hl[b.id];
      const next = reduce ? target : cur + (target - cur) * Math.min(1, dt * 12);
      if (Math.abs(next - target) > 0.002) S.busy = Math.max(S.busy, t + 0.05);
      S.hl[b.id] = Math.abs(next - target) <= 0.002 ? target : next;
    }

    const sig = `${Pr.mode}|${Pr.total}|${Pr.beamText}|${S.fonts}`;
    const idle = !resized && T > 2.4 && t > S.busy && sig === S.sig;
    if (idle && !reduce) return;
    if (resized || sig !== S.sig) renderer.invalidate();
    S.sig = sig;

    /* ── paint ── */
    const G = plateGeo(w, h);
    const states: BandState[] = Pr.bands.map((b) => ({
      id: b.id,
      color: hex(CH[b.id].color),
      share: Math.max(0, at(S.share[b.id], t)),
      p: at(S.p[b.id], t),
      open: at(S.open[b.id], t),
      sat: at(S.sat[b.id], t),
      hl: S.hl[b.id],
    }));
    const sc = scaleStep(Pr.total, G.bandBot - G.bandTop);
    const pos = renderer.frame(ctx, {
      G,
      w,
      h,
      dpr,
      T,
      bands: states,
      beamText: Pr.beamText,
      totalText: `Σ ${moneyShort(Pr.total)}`,
      scale: { px: sc.px, label: moneyShort(sc.value).replace(".00k", "k").replace(".0k", "k") },
      reduce,
    });
    placeLabels(pos, labelEls.current, G.labelX, G.labelH);
  }, !reduce);

  // fonts arrive after the first paint: repaint the cached text (rail scale, ruler) once they are ready
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => {
      if (!live) return;
      st.current.fonts = true;
      redraw();
    });
    return () => {
      live = false;
    };
  }, [redraw]);

  // reduced motion: repaint when the data changes
  useEffect(() => {
    if (reduce) redraw();
  }, [reduce, redraw, bands, total, mode, beamText, hovered, size.w, size.h]);

  const G = plateGeo(size.w || 900, size.h || 600);
  const ready = size.w > 0;

  return (
    <div ref={wrapRef} className="absolute inset-0">
      <canvas ref={canvasRef} className="absolute inset-0 block" role="img" aria-label={label} />
      {ready && !G.compact
        ? bands.map((band) => {
            const b = band.on ? band : (lastOn.current[band.id] ?? band);
            const c = CH[b.id];
            return (
              <div
                key={b.id}
                ref={(el) => {
                  labelEls.current[b.id] = el;
                }}
                className="absolute left-0 top-0 z-[2] cursor-default select-none"
                style={{ width: G.labelW, opacity: 0, willChange: "transform" }}
                onPointerEnter={() => {
                  hover.current = b.id;
                  setHovered(b.id);
                }}
                onPointerLeave={() => {
                  hover.current = null;
                  setHovered(null);
                }}
              >
                <div className={`rounded-[4px] px-1.5 py-1 transition-colors ${hovered === b.id ? "bg-ink/[0.04]" : ""}`}>
                  <p className="flex items-baseline justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink">
                      <span className="size-[7px] shrink-0" style={{ background: c.color }} />
                      {c.name}
                    </span>
                    <span className="font-mono text-[13px] font-medium tabular text-ink">{pct(b.share)}</span>
                  </p>
                  <p className="mt-0.5 font-mono text-[10.5px] tabular text-muted">
                    {roasFmt(b.roas, 2)} · {moneyShort(b.value)}
                  </p>
                </div>
              </div>
            );
          })
        : null}
    </div>
  );
}

function placeLabels(pos: LabelPos[], els: Record<string, HTMLDivElement | null>, x: number, lh: number) {
  for (const p of pos) {
    const el = els[p.id];
    if (!el) continue;
    el.style.opacity = String(p.alpha);
    el.style.pointerEvents = p.alpha > 0.5 ? "auto" : "none";
    el.style.transform = `translate(${Math.round(x - 6)}px, ${Math.round(p.y - lh / 2 - 2)}px)`;
  }
}
