// Canvas 2D renderer of Beamline's plate: an optics bench drawn like a page of a physics textbook.
// One light source for the room (above, a little to the left): every highlight is on the upper-left, every shadow falls
// on the table under its object. Static things (bench, instruments, glass, the printed scale) are cached on offscreen
// canvases and only repainted on resize; the light itself (beam, dispersion, bands on the screen) is drawn per frame.
import { clamp01, easeInOutCubic, easeOutCubic, hex, mixRGB, monoFont, rgb, smooth, type RGB } from "../canvas";
import { type Geo, type Pt, P, add, lerpP, mul, norm, perp, reflect, sub, yOnCard } from "./geometry";

export const PAPER: RGB = hex("#FBFAF6");
const CARD: RGB = hex("#FFFEFA");
const INK = "20,20,20";
const ink = (a: number) => `rgba(${INK},${a})`;

/** One channel band as the renderer sees it (already eased). */
export type BandState = { id: string; color: RGB; share: number; p: number; open: number; sat: number; hl: number };
export type Layout = { id: string; u0: number; u1: number; col: RGB; w: number };

/* ───────────────────────── colour of the light at a point of the spectrum ───────────────────────── */

export function layoutBands(bands: BandState[]): Layout[] {
  const sum = bands.reduce((a, b) => a + b.share * b.p, 0) || 1;
  let u = 0;
  return bands.map((b) => {
    const w = (b.share * b.p) / sum;
    const k = b.sat * (1 - 0.55 * Math.max(0, -b.hl));
    const L = { id: b.id, u0: u, u1: u + w, col: mixRGB(CARD, b.color, k), w: b.p };
    u += w;
    return L;
  });
}

/** Smooth spectral transitions: each band is flat inside and blends into its neighbour across a short zone. */
export function colourAt(L: Layout[], u: number): RGB {
  let r = 0;
  let g = 0;
  let b = 0;
  let sw = 0;
  for (const s of L) {
    if (s.w <= 0.001) continue;
    const bw = Math.max(0.004, Math.min(0.028, (s.u1 - s.u0) * 0.32));
    const k = smooth((u - (s.u0 - bw)) / (2 * bw)) * (1 - smooth((u - (s.u1 - bw)) / (2 * bw))) * s.w;
    if (k <= 0) continue;
    r += s.col[0] * k;
    g += s.col[1] * k;
    b += s.col[2] * k;
    sw += k;
  }
  if (sw <= 0) return CARD;
  return [r / sw, g / sw, b / sw];
}

/* ───────────────────────── small drawing helpers ───────────────────────── */

function poly(g: CanvasRenderingContext2D, pts: Pt[]) {
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
  g.closePath();
}
function seg(g: CanvasRenderingContext2D, a: Pt, b: Pt) {
  g.beginPath();
  g.moveTo(a.x, a.y);
  g.lineTo(b.x, b.y);
  g.stroke();
}
function vGrad(g: CanvasRenderingContext2D, y0: number, y1: number, stops: [number, string][]) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  return gr;
}
function hGrad(g: CanvasRenderingContext2D, x0: number, x1: number, stops: [number, string][]) {
  const gr = g.createLinearGradient(x0, 0, x1, 0);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  return gr;
}
function layer(w: number, h: number, dpr: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * dpr));
  c.height = Math.max(1, Math.round(h * dpr));
  const g = c.getContext("2d")!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { c, g };
}

/** brushed steel post (vertical rod) */
function post(g: CanvasRenderingContext2D, x: number, y0: number, y1: number, r: number) {
  g.fillStyle = hGrad(g, x - r, x + r, [
    [0, "#7E7C76"],
    [0.28, "#E8E7E2"],
    [0.5, "#B9B7B0"],
    [1, "#6A6862"],
  ]);
  g.fillRect(x - r, y0, r * 2, y1 - y0);
  g.strokeStyle = ink(0.55);
  g.lineWidth = 0.7;
  g.strokeRect(x - r, y0, r * 2, y1 - y0);
}
/** post holder + carrier clamped on the rail, with a brass thumbscrew */
function carrier(g: CanvasRenderingContext2D, x: number, railY: number, compact: boolean) {
  const cw = compact ? 22 : 40;
  const ch = compact ? 13 : 20;
  const y0 = railY - ch + (compact ? 4 : 6);
  // holder tube
  const hr = compact ? 3.6 : 6.2;
  const hh = compact ? 12 : 26;
  g.fillStyle = hGrad(g, x - hr, x + hr, [
    [0, "#1C1B19"],
    [0.3, "#4A4743"],
    [0.55, "#2B2926"],
    [1, "#141312"],
  ]);
  g.fillRect(x - hr, y0 - hh, hr * 2, hh);
  g.strokeStyle = ink(0.8);
  g.lineWidth = 0.7;
  g.strokeRect(x - hr, y0 - hh, hr * 2, hh);
  // holder thumbscrew (side)
  g.fillStyle = "#B8955A";
  g.fillRect(x + hr, y0 - hh * 0.62, compact ? 3 : 5, compact ? 3 : 4.5);
  // carrier block
  g.fillStyle = vGrad(g, y0, y0 + ch, [
    [0, "#4C4945"],
    [0.18, "#33312D"],
    [1, "#1A1917"],
  ]);
  g.beginPath();
  g.roundRect(x - cw / 2, y0, cw, ch, 2);
  g.fill();
  g.strokeStyle = ink(0.85);
  g.stroke();
  g.strokeStyle = "rgba(255,255,255,0.22)";
  g.beginPath();
  g.moveTo(x - cw / 2 + 2, y0 + 0.8);
  g.lineTo(x + cw / 2 - 2, y0 + 0.8);
  g.stroke();
  // thumbscrew on the front
  const sx = x + cw * 0.28;
  const sy = y0 + ch * 0.55;
  const sr = compact ? 2 : 3.4;
  const br = g.createRadialGradient(sx - sr * 0.4, sy - sr * 0.4, 0, sx, sy, sr);
  br.addColorStop(0, "#F0D9A6");
  br.addColorStop(0.6, "#B58F52");
  br.addColorStop(1, "#6E5025");
  g.fillStyle = br;
  g.beginPath();
  g.arc(sx, sy, sr, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = ink(0.7);
  g.stroke();
}

/* ───────────────────────── static layers ───────────────────────── */

function drawBack(g: CanvasRenderingContext2D, G: Geo) {
  const { w, h, compact } = G;
  /* wall and table: light from above falls off toward the table */
  g.fillStyle = vGrad(g, 0, G.tableY, [
    [0, "#FCFBF8"],
    [1, "#F4F1E9"],
  ]);
  g.fillRect(0, 0, w, G.tableY);
  g.fillStyle = vGrad(g, G.tableY, h, [
    [0, "#ECE7DC"],
    [0.55, "#E7E1D4"],
    [1, "#E1DBCC"],
  ]);
  g.fillRect(0, G.tableY, w, h - G.tableY);
  g.strokeStyle = ink(0.16);
  g.lineWidth = 0.75;
  seg(g, P(0, G.tableY), P(w, G.tableY));
  g.strokeStyle = "rgba(255,255,255,0.7)";
  seg(g, P(0, G.tableY + 1), P(w, G.tableY + 1));

  /* shadows on the table (soft, multiplied) */
  const shadowY = (k: number) => G.tableY + (G.railY - G.tableY) * k;
  g.save();
  g.globalCompositeOperation = "multiply";
  g.filter = `blur(${compact ? 3 : 6}px)`;
  const blob = (x: number, y: number, rx: number, ry: number, a: number) => {
    g.fillStyle = `rgba(92,78,54,${a})`;
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  };
  // collimator
  const tubeC = sub(G.C0, mul(G.dIn, G.tubeLen * 0.5));
  blob(tubeC.x + 10, shadowY(0.42), G.tubeLen * 0.62, compact ? 3 : 6, 0.26);
  // prism: a soft wedge (the glass lets light through, so the middle is lighter: the caustic is drawn after)
  {
    const pcx = G.A.x + G.s * 0.08;
    const py = shadowY(0.5);
    g.fillStyle = "rgba(92,78,54,0.24)";
    g.beginPath();
    g.moveTo(pcx - G.s * 0.56, py + (compact ? 3 : 6));
    g.lineTo(pcx + G.s * 0.6, py + (compact ? 3 : 6));
    g.lineTo(pcx + G.s * 0.12, py - (compact ? 6 : 12));
    g.closePath();
    g.fill();
  }
  // screen
  blob(G.cardX + G.cardW * 0.5 + 12, shadowY(0.66), G.cardW * 1.05, compact ? 3 : 5, 0.24);
  // rail contact shadow
  g.fillStyle = "rgba(92,78,54,0.22)";
  g.fillRect(G.railX0 + 4, G.railY + (compact ? 13 : 19), G.railX1 - G.railX0 - 8, compact ? 4 : 7);
  g.restore();
  g.filter = "none";

  // caustic: the glass focuses the room light into a narrow brighter streak inside its own shadow
  {
    const cx = G.A.x + G.s * 0.14;
    const cy = shadowY(0.5) + (compact ? 1 : 2.5);
    const rx = G.s * 0.17;
    const ry = compact ? 1.6 : 2.8;
    g.save();
    g.filter = `blur(${compact ? 0.8 : 1.4}px)`;
    const cg = g.createRadialGradient(cx, cy, 0, cx, cy, rx);
    cg.addColorStop(0, "rgba(252,248,236,0.85)");
    cg.addColorStop(0.7, "rgba(250,244,228,0.45)");
    cg.addColorStop(1, "rgba(250,244,228,0)");
    g.fillStyle = cg;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
    g.filter = "none";
  }

  /* rail: top face, front face with an engraved centimetre scale */
  {
    const x0 = G.railX0;
    const x1 = G.railX1;
    const top = compact ? 3.5 : 5;
    const front = compact ? 9 : 14;
    const y = G.railY;
    g.fillStyle = vGrad(g, y, y + top, [
      [0, "#E3E0D8"],
      [1, "#C8C3B8"],
    ]);
    g.fillRect(x0, y, x1 - x0, top);
    g.fillStyle = vGrad(g, y + top, y + top + front, [
      [0, "#BAB5AA"],
      [0.45, "#A29D92"],
      [1, "#8C877C"],
    ]);
    g.fillRect(x0, y + top, x1 - x0, front);
    g.strokeStyle = "rgba(255,255,255,0.45)";
    g.lineWidth = 0.75;
    seg(g, P(x0, y + top + 0.5), P(x1, y + top + 0.5));
    g.strokeStyle = ink(0.6);
    g.strokeRect(x0, y, x1 - x0, top + front);
    // end caps
    g.fillStyle = "#5E5A52";
    g.fillRect(x0, y, compact ? 3 : 5, top + front);
    g.fillRect(x1 - (compact ? 3 : 5), y, compact ? 3 : 5, top + front);
    // engraved scale
    if (!compact) {
      const step = 8;
      g.font = monoFont(7, 500);
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      let n = 0;
      for (let x = x0 + 14; x < x1 - 12; x += step, n++) {
        const major = n % 10 === 0;
        const mid = n % 5 === 0;
        const l = major ? 6 : mid ? 4.5 : 2.6;
        g.strokeStyle = ink(0.58);
        g.lineWidth = 0.7;
        seg(g, P(x, y + top + 1), P(x, y + top + 1 + l));
        g.strokeStyle = "rgba(255,255,255,0.28)";
        seg(g, P(x + 0.8, y + top + 1), P(x + 0.8, y + top + 1 + l));
        if (major && n > 0) {
          g.fillStyle = ink(0.66);
          g.fillText(String(n / 10), x, y + top + front - 2);
        }
      }
    }
  }

  /* stands: collimator post, prism post, screen post — each in a holder on a carrier */
  const postR = compact ? 2.4 : 4.2;
  const holderTop = G.railY - (compact ? 21 : 40);
  post(g, G.colPostX, G.colPostTop, holderTop + 2, postR);
  post(g, G.A.x + G.depth.x * 0.4, G.discY + G.discRy + (compact ? 4 : 7), holderTop + 2, postR * 1.15);
  const cardPostX = G.cardX + G.cardW * 0.5;
  post(g, cardPostX, G.cardBot + (compact ? 4 : 7), holderTop + 2, postR);
  carrier(g, G.colPostX, G.railY, compact);
  carrier(g, G.A.x + G.depth.x * 0.4, G.railY, compact);
  carrier(g, cardPostX, G.railY, compact);

  /* collimator: black anodised tube on a tilt clamp, brass bezel, slit adjuster */
  drawCollimator(g, G);

  /* prism table: a black disc seen from slightly above */
  {
    const cx = G.A.x + G.depth.x * 0.4;
    const y = G.discY;
    const rx = G.discRx;
    const ry = G.discRy;
    const th = compact ? 4 : 7;
    g.fillStyle = hGrad(g, cx - rx, cx + rx, [
      [0, "#141312"],
      [0.3, "#3E3B37"],
      [0.6, "#24221F"],
      [1, "#100F0E"],
    ]);
    g.beginPath();
    g.ellipse(cx, y, rx, ry, 0, 0, Math.PI);
    g.lineTo(cx - rx, y + th);
    g.ellipse(cx, y + th, rx, ry, 0, Math.PI, 0, true);
    g.closePath();
    g.fill();
    g.strokeStyle = ink(0.9);
    g.lineWidth = 0.7;
    g.stroke();
    g.fillStyle = vGrad(g, y - ry, y + ry, [
      [0, "#4A4743"],
      [1, "#2A2825"],
    ]);
    g.beginPath();
    g.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.3)";
    g.beginPath();
    g.ellipse(cx, y, rx - 1.5, ry - 1, 0, Math.PI * 1.05, Math.PI * 1.75);
    g.stroke();
    // contact shadow of the prism on the disc
    g.save();
    g.filter = "blur(1.5px)";
    g.fillStyle = "rgba(0,0,0,0.45)";
    g.fillRect(G.B.x + 4, G.B.y - 1, G.C.x - G.B.x - 2, 2.5);
    g.restore();
    g.filter = "none";
  }

  /* glass body: the far edges show through, the volume is a faint cool tint */
  {
    const D = G.depth;
    const A2 = add(G.A, D);
    const B2 = add(G.B, D);
    const C2 = add(G.C, D);
    g.fillStyle = "rgba(186,210,203,0.36)";
    poly(g, [G.A, A2, C2, G.C, G.B]);
    g.fill();
    g.strokeStyle = ink(0.26);
    g.lineWidth = 0.6;
    seg(g, A2, B2);
    seg(g, B2, C2);
    // the disc's far rim, displaced by refraction where it is seen through the glass
    g.save();
    poly(g, [G.A, G.C, G.B]);
    g.clip();
    g.strokeStyle = "rgba(255,255,255,0.22)";
    g.beginPath();
    g.ellipse(G.A.x + D.x * 0.4, G.discY + (compact ? 3 : 6), G.discRx - 2, G.discRy - 1, 0, Math.PI * 1.08, Math.PI * 1.92);
    g.stroke();
    g.restore();
  }

  /* the screen: a white card in a brass clamp, its edge thickness on the right */
  {
    const { cardX: x, cardW: cw, cardTop: y0, cardBot: y1 } = G;
    const th = compact ? 2.5 : 4;
    g.fillStyle = "#D5CFC2";
    g.fillRect(x + cw, y0 + 1.5, th, y1 - y0 - 1.5);
    g.fillStyle = "#ECE8DE";
    g.fillRect(x + 1, y0 - 2, cw + th - 1, 2);
    g.fillStyle = rgb(CARD);
    g.fillRect(x, y0, cw, y1 - y0);
    // clamp
    const cy = y1 - (compact ? 3 : 5);
    const chh = compact ? 7 : 12;
    g.fillStyle = vGrad(g, cy, cy + chh, [
      [0, "#E7CB93"],
      [0.35, "#B8925A"],
      [1, "#6F5228"],
    ]);
    g.fillRect(x - 2, cy, cw + th + 4, chh);
    g.strokeStyle = ink(0.75);
    g.lineWidth = 0.7;
    g.strokeRect(x - 2, cy, cw + th + 4, chh);
  }
}

function drawCollimator(g: CanvasRenderingContext2D, G: Geo) {
  const { tubeLen: L, tubeR: r, compact } = G;
  const bez = compact ? 5 : 9;
  g.save();
  g.translate(G.C0.x, G.C0.y);
  g.rotate(-G.rise);
  // body
  g.fillStyle = vGrad(g, -r, r, [
    [0, "#5C5852"],
    [0.22, "#3A3733"],
    [0.62, "#1D1C1A"],
    [1, "#2B2926"],
  ]);
  g.fillRect(-L, -r, L - bez, r * 2);
  g.strokeStyle = "rgba(255,255,255,0.3)";
  g.lineWidth = 0.9;
  seg(g, P(-L + 3, -r * 0.6), P(-bez - 2, -r * 0.6));
  g.strokeStyle = ink(0.9);
  g.lineWidth = 0.75;
  g.strokeRect(-L, -r, L - bez, r * 2);
  // tilt clamp ring around the middle
  const cxm = -L * 0.52;
  g.fillStyle = vGrad(g, -r - 1.5, r + 1.5, [
    [0, "#4D4A45"],
    [0.4, "#25231F"],
    [1, "#161513"],
  ]);
  g.fillRect(cxm - (compact ? 4 : 7), -r - 1.5, compact ? 8 : 14, r * 2 + 3);
  g.strokeRect(cxm - (compact ? 4 : 7), -r - 1.5, compact ? 8 : 14, r * 2 + 3);
  // rear cap + slit adjuster knob
  g.fillStyle = "#171614";
  g.fillRect(-L - (compact ? 3 : 5), -r * 0.8, compact ? 3 : 5, r * 1.6);
  g.strokeRect(-L - (compact ? 3 : 5), -r * 0.8, compact ? 3 : 5, r * 1.6);
  if (!compact) {
    const kx = -L + 9;
    g.fillStyle = hGrad(g, kx, kx + 11, [
      [0, "#7A5A2C"],
      [0.3, "#E5C78F"],
      [1, "#6E5025"],
    ]);
    g.fillRect(kx, -r - 6, 11, 6);
    g.strokeRect(kx, -r - 6, 11, 6);
    g.strokeStyle = ink(0.35);
    g.lineWidth = 0.5;
    for (let i = 1; i < 6; i++) seg(g, P(kx + i * 1.85, -r - 6), P(kx + i * 1.85, -r));
  }
  // brass bezel (lens ring), knurled
  g.fillStyle = vGrad(g, -r - 2.5, r + 2.5, [
    [0, "#8A6A38"],
    [0.24, "#EED3A0"],
    [0.55, "#B58F52"],
    [1, "#5F4420"],
  ]);
  g.fillRect(-bez, -r - 2.5, bez, r * 2 + 5);
  g.strokeStyle = ink(0.85);
  g.lineWidth = 0.75;
  g.strokeRect(-bez, -r - 2.5, bez, r * 2 + 5);
  g.strokeStyle = ink(0.22);
  g.lineWidth = 0.5;
  for (let i = 1; i < bez; i += compact ? 1.6 : 1.8) seg(g, P(-bez + i, -r - 2.5), P(-bez + i, r + 2.5));
  // engraving
  if (!compact) {
    g.font = monoFont(6.5, 500);
    g.fillStyle = "rgba(255,255,255,0.5)";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText("f 160 · Ø 30", -L * 0.4, 1.5);
  }
  // aperture: the slit the light leaves through
  g.fillStyle = "#121110";
  g.beginPath();
  g.ellipse(0, 0, compact ? 1.4 : 2.2, r * 0.62, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "rgba(255,250,236,1)";
  g.fillRect(-0.6, -G.beamHW, 1.6, G.beamHW * 2);
  g.restore();
}

function drawGlass(g: CanvasRenderingContext2D, G: Geo) {
  const { A, B, C, depth: D, compact } = G;
  const A2 = add(A, D);
  const C2 = add(C, D);
  /* right face, seen obliquely: it reflects more (Fresnel) */
  {
    const n = norm(perp(sub(C, A)));
    const m0 = lerpP(A, C, 0.5);
    const gr = g.createLinearGradient(m0.x, m0.y, m0.x - n.x * 22, m0.y - n.y * 22);
    gr.addColorStop(0, "rgba(255,255,255,0.62)");
    gr.addColorStop(0.5, "rgba(228,238,235,0.46)");
    gr.addColorStop(1, "rgba(196,216,210,0.42)");
    g.fillStyle = gr;
    poly(g, [A, A2, C2, C]);
    g.fill();
  }
  /* front face: reflection of the room light at the top left, a cooler tint toward the base */
  {
    const gr = g.createLinearGradient(A.x - G.s * 0.3, A.y, C.x, C.y);
    gr.addColorStop(0, "rgba(255,255,255,0.38)");
    gr.addColorStop(0.45, "rgba(232,242,239,0.12)");
    gr.addColorStop(1, "rgba(150,182,174,0.2)");
    g.fillStyle = gr;
    poly(g, [A, B, C]);
    g.fill();
  }
  /* thickness: glass looks darker and greener near its edges (light travels through more of it) */
  g.save();
  poly(g, [A, B, C]);
  g.clip();
  g.strokeStyle = "rgba(58,96,88,0.22)";
  g.lineWidth = compact ? 5 : 10;
  g.lineJoin = "round";
  poly(g, [A, B, C]);
  g.stroke();
  g.strokeStyle = "rgba(64,100,92,0.12)";
  g.lineWidth = compact ? 2 : 3;
  poly(g, [A, B, C]);
  g.stroke();
  g.restore();
  /* bevel: a thin bright line just inside the edges */
  {
    const cen = P((A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3);
    const k = compact ? 0.05 : 0.035;
    const ins = [A, B, C].map((p) => lerpP(p, cen, k));
    g.strokeStyle = "rgba(255,255,255,0.8)";
    g.lineWidth = 0.9;
    poly(g, ins);
    g.stroke();
  }
  /* specular streak on the left face, near the apex (the room light) */
  {
    const a = lerpP(A, B, 0.06);
    const b = lerpP(A, B, 0.36);
    const n = norm(perp(sub(B, A)));
    g.fillStyle = "rgba(255,255,255,0.85)";
    poly(g, [add(a, mul(n, -1.2)), add(b, mul(n, -0.3)), add(b, mul(n, compact ? 1.2 : 2.4)), add(a, mul(n, compact ? 1.5 : 3))]);
    g.fill();
  }
  /* ink outline: front triangle, right face, apex edge */
  g.strokeStyle = ink(0.82);
  g.lineWidth = compact ? 0.8 : 1;
  g.lineJoin = "round";
  poly(g, [A, B, C]);
  g.stroke();
  g.lineWidth = compact ? 0.65 : 0.8;
  g.beginPath();
  g.moveTo(A.x, A.y);
  g.lineTo(A2.x, A2.y);
  g.lineTo(C2.x, C2.y);
  g.lineTo(C.x, C.y);
  g.stroke();
}

function drawPrint(g: CanvasRenderingContext2D, G: Geo) {
  /* the printed scale on the screen: 0 – 100 %, ink over the light */
  const { cardX: x, cardW: cw, compact } = G;
  g.strokeStyle = ink(0.85);
  g.fillStyle = ink(0.85);
  g.lineWidth = 0.7;
  g.font = monoFont(compact ? 6.5 : 7.5, 500);
  g.textAlign = "left";
  g.textBaseline = "middle";
  for (let i = 0; i <= 20; i++) {
    const y = yOnCard(G, i / 20);
    const major = i % 2 === 0;
    const l = major ? (compact ? 5 : 7) : compact ? 3 : 4;
    seg(g, P(x, y), P(x + l, y));
    if (i % 4 === 0 && !compact) g.fillText(String(i * 5), x + 9.5, y + 0.5);
    if (compact && i % 10 === 0) g.fillText(String(i * 5), x + 6.5, y + 0.5);
  }
  g.strokeStyle = ink(0.8);
  g.lineWidth = 0.8;
  g.strokeRect(x, G.cardTop, cw, G.cardBot - G.cardTop);

  /* key, in the foreground: how saturation reads as ROAS (one swatch row per channel) */
  if (!compact) {
    const kx = G.railX0 + 8;
    const ky = G.h - 40;
    const bw = 70;
    const rows = ["#3D5AFE", "#16A34A", "#F59E0B", "#E5484D"];
    g.font = monoFont(9, 500);
    g.fillStyle = ink(0.8);
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText("ROAS", kx, ky + 7);
    const bx = kx + 36;
    rows.forEach((c, i) => {
      const col = hex(c);
      const gr = g.createLinearGradient(bx, 0, bx + bw, 0);
      gr.addColorStop(0, rgb(mixRGB(CARD, col, satOf(1.8))));
      gr.addColorStop(1, rgb(mixRGB(CARD, col, satOf(5.4))));
      g.fillStyle = gr;
      g.fillRect(bx, ky + i * 4, bw, 3);
    });
    g.strokeStyle = ink(0.5);
    g.lineWidth = 0.6;
    g.strokeRect(bx - 0.5, ky - 0.5, bw + 1, 16);
    g.fillStyle = ink(0.62);
    g.font = monoFont(8.5, 500);
    g.fillText("1.8×", bx, ky + 26);
    g.textAlign = "right";
    g.fillText("5.4×", bx + bw, ky + 26);
  }
}

/* ───────────────────────── the renderer ───────────────────────── */

export type FrameIn = {
  G: Geo;
  w: number;
  h: number;
  dpr: number;
  /** seconds since the plate's entrance started (huge = done) */
  T: number;
  bands: BandState[];
  beamText: string;
  totalText: string;
  scale: { px: number; label: string };
  reduce: boolean;
};

export type LabelPos = { id: string; y: number; alpha: number };

export class PlateRenderer {
  private back: HTMLCanvasElement | null = null;
  private glass: HTMLCanvasElement | null = null;
  private print: HTMLCanvasElement | null = null;
  private light: { c: HTMLCanvasElement; g: CanvasRenderingContext2D; x: number; y: number; w: number; h: number } | null = null;
  private key = "";

  invalidate() {
    this.key = "";
  }

  private ensure(G: Geo, w: number, h: number, dpr: number) {
    const key = `${w}x${h}@${dpr}`;
    if (key === this.key && this.back) return;
    this.key = key;
    const b = layer(w, h, dpr);
    drawBack(b.g, G);
    this.back = b.c;
    const gl = layer(w, h, dpr);
    drawGlass(gl.g, G);
    this.glass = gl.c;
    const pr = layer(w, h, dpr);
    drawPrint(pr.g, G);
    this.print = pr.c;
    // offscreen for the light (bounding box of the dispersion, from the entry point to the screen)
    const x0 = Math.floor(G.E.x - 6);
    const y0 = Math.floor(Math.min(G.Xtop.y, G.E.y, G.bandTop) - 8);
    const x1 = Math.ceil(G.cardX + 2);
    const y1 = Math.ceil(G.bandBot + 8);
    const L = layer(x1 - x0, y1 - y0, dpr);
    this.light = { c: L.c, g: L.g, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  /** Draws one frame; returns where each band's label should sit. */
  frame(ctx: CanvasRenderingContext2D, f: FrameIn): LabelPos[] {
    const { G, w, h, dpr, T, reduce } = f;
    this.ensure(G, w, h, dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    /* entrance timeline (seconds) */
    const objA = reduce ? 1 : smooth(T / 0.38);
    const objY = reduce ? 0 : (1 - easeOutCubic(T / 0.5)) * 6;
    const pb = reduce ? 1 : easeInOutCubic((T - 0.42) / 0.5); // beam: collimator → glass
    const pi = reduce ? 1 : easeOutCubic((T - 0.9) / 0.22); // inside the glass
    const pf = reduce ? 1 : easeOutCubic((T - 1.08) / 0.3); // the light leaves the glass
    const rise = reduce ? 1 : 0.04 + 0.96 * easeInOutCubic((T - 1.32) / 0.62); // the stack rises on the screen
    const annA = reduce ? 1 : smooth((T - 0.88) / 0.3);
    const arcA = reduce ? 1 : smooth((T - 1.0) / 0.3);
    const lateA = reduce ? 1 : smooth((T - 1.7) / 0.3);

    const L = layoutBands(f.bands);

    /* 1 · bench, instruments, glass body */
    ctx.globalAlpha = objA;
    ctx.drawImage(this.back!, 0, objY, w, h);
    ctx.globalAlpha = 1;

    /* 2 · the incoming beam: thin, white to warm, drawn with ink edges */
    const E = G.E;
    const head = lerpP(G.C0, E, pb);
    if (pb > 0) {
      const n = perp(G.dIn);
      const hw = G.beamHW;
      const a0 = add(G.C0, mul(n, hw));
      const a1 = add(head, mul(n, hw));
      const b1 = sub(head, mul(n, hw));
      const b0 = sub(G.C0, mul(n, hw));
      const gr = ctx.createLinearGradient(G.C0.x, G.C0.y, E.x, E.y);
      gr.addColorStop(0, "rgba(255,253,246,1)");
      gr.addColorStop(1, "rgba(255,244,214,1)");
      ctx.fillStyle = gr;
      poly(ctx, [a0, a1, b1, b0]);
      ctx.fill();
      ctx.strokeStyle = "rgba(226,170,80,0.55)";
      ctx.lineWidth = 0.9;
      seg(ctx, G.C0, head);
      ctx.strokeStyle = ink(0.62);
      ctx.lineWidth = 0.7;
      seg(ctx, a0, a1);
      seg(ctx, b0, b1);
    }

    /* 3 · a faint reflection off the entry face (glass reflects a few percent) */
    if (pi > 0 && !G.compact) {
      const r = norm(reflect(G.dIn, G.nL));
      ctx.strokeStyle = `rgba(${INK},${0.2 * pi})`;
      ctx.setLineDash([1.5, 3]);
      ctx.lineWidth = 0.7;
      seg(ctx, E, add(E, mul(r, 46 * pi)));
      ctx.setLineDash([]);
    }

    /* 4 · inside the glass: the white beam bends toward the base and starts to separate */
    const Lt = this.light!;
    const lg = Lt.g;
    const blue = G.Xbot;
    const red = G.Xtop;
    const N_IN = 28;
    if (pi > 0) {
      lg.setTransform(dpr, 0, 0, dpr, -Lt.x * dpr, -Lt.y * dpr);
      lg.clearRect(Lt.x, Lt.y, Lt.w, Lt.h);
      const n = perp(G.dIn);
      for (let i = 0; i < N_IN; i++) {
        const u0 = i / N_IN;
        const u1 = (i + 1.6) / N_IN;
        const s0 = add(E, mul(n, (u0 - 0.5) * 2 * G.beamHW));
        const s1 = add(E, mul(n, (Math.min(1, u1) - 0.5) * 2 * G.beamHW));
        const e0 = lerpP(blue, red, u0);
        const e1 = lerpP(blue, red, Math.min(1, u1));
        lg.fillStyle = rgb(mixRGB(colourAt(L, (u0 + Math.min(1, u1)) / 2), [255, 252, 244], 0.12));
        poly(lg, [s0, lerpP(s0, e0, pi), lerpP(s1, e1, pi), s1]);
        lg.fill();
      }
      ctx.globalAlpha = 0.85;
      ctx.drawImage(Lt.c, Lt.x, Lt.y, Lt.w, Lt.h);
      ctx.globalAlpha = 1;
      // the refracted beam's edges, in ink
      ctx.strokeStyle = ink(0.42 * pi);
      ctx.lineWidth = 0.6;
      seg(ctx, add(E, mul(n, -G.beamHW)), lerpP(add(E, mul(n, -G.beamHW)), blue, pi));
      seg(ctx, add(E, mul(n, G.beamHW)), lerpP(add(E, mul(n, G.beamHW)), red, pi));
    }

    /* 5 · the glass surface over it */
    ctx.globalAlpha = objA;
    ctx.drawImage(this.glass!, 0, objY, w, h);
    ctx.globalAlpha = 1;

    /* 6 · the dispersed light in the air, from the exit face to the screen */
    const R = (u: number) => P(G.cardX, yOnCard(G, u, rise));
    const X = (u: number) => lerpP(blue, red, u);
    if (pf > 0) {
      lg.setTransform(dpr, 0, 0, dpr, -Lt.x * dpr, -Lt.y * dpr);
      lg.clearRect(Lt.x, Lt.y, Lt.w, Lt.h);
      const N = G.compact ? 48 : 96;
      for (let i = 0; i < N; i++) {
        const u0 = i / N;
        const u1 = Math.min(1, (i + 1.5) / N);
        const x0 = X(u0);
        const x1 = X(u1);
        const r0 = lerpP(x0, R(u0), pf);
        const r1 = lerpP(x1, R(u1), pf);
        lg.fillStyle = rgb(colourAt(L, (u0 + u1) / 2));
        poly(lg, [x0, r0, r1, x1]);
        lg.fill();
      }
      // the light thins out with distance from the prism
      lg.globalCompositeOperation = "destination-in";
      const mid0 = X(0.5);
      const mid1 = R(0.5);
      const fade = lg.createLinearGradient(mid0.x, mid0.y, mid1.x, mid1.y);
      fade.addColorStop(0, "rgba(0,0,0,1)");
      fade.addColorStop(1, "rgba(0,0,0,0.62)");
      lg.fillStyle = fade;
      lg.fillRect(Lt.x, Lt.y, Lt.w, Lt.h);
      lg.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 0.4;
      ctx.drawImage(Lt.c, Lt.x, Lt.y, Lt.w, Lt.h);
      ctx.globalAlpha = 1;
      // edges of the fan in ink, faint band boundaries
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = ink(0.5);
      seg(ctx, X(0), lerpP(X(0), R(0), pf));
      seg(ctx, X(1), lerpP(X(1), R(1), pf));
      ctx.strokeStyle = ink(0.12);
      ctx.lineWidth = 0.6;
      for (let i = 0; i < L.length - 1; i++) {
        if (L[i].w < 0.05 || L[i + 1].w < 0.05) continue;
        const u = L[i].u1;
        seg(ctx, X(u), lerpP(X(u), R(u), pf));
      }
    }

    /* 7 · the spectrum on the screen: four contiguous bands, height = share, saturation = ROAS */
    const top = yOnCard(G, 1, rise);
    if (pf >= 1 || reduce) {
      const gr = ctx.createLinearGradient(0, G.bandBot, 0, top);
      const STOPS = 72;
      for (let i = 0; i <= STOPS; i++) gr.addColorStop(i / STOPS, rgb(colourAt(L, i / STOPS)));
      ctx.fillStyle = gr;
      ctx.fillRect(G.cardX + 0.5, top, G.cardW - 1, G.bandBot - top);
      // the card is angled toward the light: a touch darker on its far side
      ctx.fillStyle = hGrad(ctx, G.cardX, G.cardX + G.cardW, [
        [0, "rgba(255,255,255,0.10)"],
        [1, "rgba(0,0,0,0.07)"],
      ]);
      ctx.fillRect(G.cardX + 0.5, top, G.cardW - 1, G.bandBot - top);
      // shutters: a channel switched off is closed by a slit shutter in front of its band
      f.bands.forEach((b, i) => {
        const lay = L[i];
        const y0 = yOnCard(G, lay.u1, rise);
        const y1 = yOnCard(G, lay.u0, rise);
        const bh = y1 - y0;
        const k = 1 - b.open;
        if (k <= 0.01 || bh < 0.5) return;
        const bl = (bh / 2) * k;
        const bx = G.cardX - (G.compact ? 4 : 7);
        const bw = G.cardW + (G.compact ? 6 : 10);
        for (const [yy, hh, edge] of [
          [y0, bl, y0 + bl],
          [y1 - bl, bl, y1 - bl],
        ] as const) {
          ctx.fillStyle = vGrad(ctx, yy, yy + hh, [
            [0, "#3B3935"],
            [1, "#1B1A18"],
          ]);
          ctx.fillRect(bx, yy, bw, hh);
          ctx.strokeStyle = ink(0.9);
          ctx.lineWidth = 0.7;
          ctx.strokeRect(bx, yy, bw, hh);
          ctx.strokeStyle = "rgba(255,255,255,0.32)";
          seg(ctx, P(bx + 1, edge), P(bx + bw - 1, edge));
        }
      });
    }

    /* 8 · the printed scale over the light */
    ctx.globalAlpha = objA;
    ctx.drawImage(this.print!, 0, objY, w, h);
    ctx.globalAlpha = 1;

    /* 9 · annotations in ink */
    ctx.fillStyle = ink(0.86);
    ctx.strokeStyle = ink(0.75);
    // the budget, written along the beam
    if (annA > 0 && !G.compact) {
      const mid = lerpP(G.C0, E, 0.47);
      const n = perp(G.dIn);
      const at = add(mid, mul(n, -(G.beamHW + 7)));
      ctx.save();
      ctx.globalAlpha = annA;
      ctx.translate(at.x, at.y);
      ctx.rotate(-G.rise);
      ctx.font = monoFont(9.5, 500);
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(f.beamText, 0, 0);
      ctx.restore();
    }
    // angle of incidence: the normal, the arc, the value
    if (arcA > 0 && !G.compact) {
      ctx.save();
      ctx.globalAlpha = arcA;
      ctx.setLineDash([2, 3]);
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = ink(0.55);
      seg(ctx, add(E, mul(G.nL, 34)), sub(E, mul(G.nL, 22)));
      ctx.setLineDash([]);
      const a1 = Math.atan2(-G.dIn.y, -G.dIn.x);
      const a2 = Math.atan2(G.nL.y, G.nL.x);
      ctx.strokeStyle = ink(0.8);
      ctx.beginPath();
      ctx.arc(E.x, E.y, 21, Math.min(a1, a2), Math.max(a1, a2));
      ctx.stroke();
      ctx.font = monoFont(9.5, 500);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const at = add(E, mul(G.nL, 44));
      ctx.fillText(`i ${Math.round((G.incidence * 180) / Math.PI)}°`, at.x, at.y);
      ctx.textAlign = "left";
      ctx.fillStyle = ink(0.55);
      ctx.fillText("n 1.52", G.A.x - 14, G.A.y + G.s * 0.7);
      ctx.restore();
    }
    // total at the top of the screen
    if (lateA > 0) {
      ctx.save();
      ctx.globalAlpha = lateA;
      ctx.font = monoFont(G.compact ? 8.5 : 10, 500);
      ctx.fillStyle = ink(0.86);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(f.totalText, G.cardX - 1, G.cardTop - (G.compact ? 5 : 8));
      // scale bar, in the foreground of the table
      if (!G.compact) {
      const sx1 = w - (G.compact ? 12 : 22);
      const sx0 = sx1 - f.scale.px;
      const sy = h - (G.compact ? 12 : 18);
      ctx.strokeStyle = ink(0.8);
      ctx.lineWidth = 0.8;
      seg(ctx, P(sx0, sy), P(sx1, sy));
      seg(ctx, P(sx0, sy - 3.5), P(sx0, sy + 3.5));
      seg(ctx, P(sx1, sy - 3.5), P(sx1, sy + 3.5));
      ctx.font = monoFont(G.compact ? 8 : 9, 500);
      ctx.textAlign = "right";
      ctx.fillText(f.scale.label, sx0 - 6, sy + 3);
      }
      ctx.restore();
    }

    /* 10 · label slots + leader lines */
    const out: LabelPos[] = [];
    if (!G.compact) {
      const vis = L.map((lay, i) => ({ lay, i, yc: yOnCard(G, (lay.u0 + lay.u1) / 2, rise) })).filter((v) => v.lay.w > 0.05 && v.lay.u1 - v.lay.u0 > 0.0005);
      // stack from the bottom, keep them apart, keep them inside the plate
      const ys = vis.map((v) => v.yc);
      const gap = G.labelH + 6;
      for (let i = 1; i < ys.length; i++) ys[i] = Math.min(ys[i], ys[i - 1] - gap);
      const minY = G.bandTop - 10 + G.labelH / 2;
      if (ys.length && ys[ys.length - 1] < minY) {
        ys[ys.length - 1] = minY;
        for (let i = ys.length - 2; i >= 0; i--) ys[i] = Math.max(ys[i], ys[i + 1] + gap);
      }
      vis.forEach((v, k) => {
        const appear = reduce ? 1 : smooth((rise * 1.04 - (v.lay.u0 + v.lay.u1) / 2) / 0.12) * (pf >= 1 ? 1 : 0);
        const a = appear * clamp01((v.lay.w - 0.05) / 0.5);
        out.push({ id: v.lay.id, y: ys[k], alpha: a });
        if (a <= 0.01) return;
        const x0 = G.cardX + G.cardW + 4;
        const xe = G.cardX + G.cardW + 14;
        const x1 = G.labelX - 7;
        ctx.globalAlpha = a;
        ctx.strokeStyle = ink(0.62);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(x0, v.yc);
        ctx.lineTo(xe, v.yc);
        ctx.lineTo(x1, ys[k]);
        ctx.lineTo(x1 + 4, ys[k]);
        ctx.stroke();
        ctx.fillStyle = ink(0.85);
        ctx.beginPath();
        ctx.arc(x0, v.yc, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });
      // hidden labels (filtered channels)
      for (const lay of L) if (!out.find((o) => o.id === lay.id)) out.push({ id: lay.id, y: 0, alpha: 0 });
    }
    return out;
  }
}

/** Band saturation from ROAS: weak returns read as pale light, strong returns as deep colour. */
export const satOf = (roas: number) => 0.42 + 0.58 * clamp01((roas - 1.8) / 3.6);

/** A round scale step so the scale bar is 28–64 px long. */
export function scaleStep(total: number, pxPerTotal: number) {
  const steps = [5e3, 1e4, 2e4, 25e3, 5e4, 1e5, 2e5, 25e4, 5e5, 1e6];
  for (const s of steps) {
    const px = (s / total) * pxPerTotal;
    if (px >= 28) return { value: s, px: Math.min(px, 90) };
  }
  return { value: steps[steps.length - 1], px: 40 };
}
