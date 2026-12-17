// Geometry of the optics-bench plate, in canvas pixels. Pure functions: the renderer and the DOM labels both use it.
// The beam really refracts: Snell's law at the entry face (incidence ≈ 47°, near minimum deviation) and at the exit face.
// The dispersion itself is exaggerated (a textbook plate does the same) so the bands can be read as data.

export type Pt = { x: number; y: number };
export const P = (x: number, y: number): Pt => ({ x, y });
export const add = (a: Pt, b: Pt) => P(a.x + b.x, a.y + b.y);
export const sub = (a: Pt, b: Pt) => P(a.x - b.x, a.y - b.y);
export const mul = (a: Pt, k: number) => P(a.x * k, a.y * k);
export const lerpP = (a: Pt, b: Pt, k: number) => P(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k);
export const dot = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y;
export const norm = (a: Pt) => {
  const l = Math.hypot(a.x, a.y) || 1;
  return P(a.x / l, a.y / l);
};
export const perp = (a: Pt) => P(-a.y, a.x);

/** Snell: unit direction d meets a surface whose unit normal n points back toward the incoming side; eta = n1 / n2. */
export function refract(d: Pt, n: Pt, eta: number): Pt {
  const cosi = -dot(n, d);
  const k = Math.max(0, 1 - eta * eta * (1 - cosi * cosi));
  return norm(add(mul(d, eta), mul(n, eta * cosi - Math.sqrt(k))));
}
export const reflect = (d: Pt, n: Pt) => sub(d, mul(n, 2 * dot(d, n)));

/** Where the ray o + t·d crosses the line through a and b. */
export function hitLine(o: Pt, d: Pt, a: Pt, b: Pt): Pt {
  const e = sub(b, a);
  const den = d.x * e.y - d.y * e.x || 1e-6;
  const t = ((a.x - o.x) * e.y - (a.y - o.y) * e.x) / den;
  return add(o, mul(d, t));
}

export const GLASS_N = 1.52;
const RISE = (17 * Math.PI) / 180; // the collimator is tilted so the beam rises into the prism

export function plateGeo(w: number, h: number) {
  const compact = w < 640;
  /* prism: equilateral, apex up, seen face-on with a little extrusion (we look slightly from above and from the left) */
  const s = compact ? Math.min(w * 0.3, h * 0.33) : Math.min(w * 0.25, h * 0.36);
  const hT = (s * Math.sqrt(3)) / 2;
  const cx = compact ? w * 0.39 : w * 0.415;
  const apexY = compact ? Math.max(h * 0.16, 96) : h * 0.12;
  const A = P(cx, apexY);
  const B = P(cx - s / 2, apexY + hT);
  const C = P(cx + s / 2, apexY + hT);
  const depth = P(s * 0.075, -s * 0.058);
  const nL = P(-Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6)); // outward normal of the left (entry) face
  const nR = P(Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6)); // outward normal of the right (exit) face
  const faceR = norm(sub(C, A));

  /* the beam */
  const E = lerpP(B, A, 0.4);
  const dIn = P(Math.cos(RISE), -Math.sin(RISE));
  const beamLen = compact ? w * 0.15 : w * 0.2;
  const C0 = sub(E, mul(dIn, beamLen)); // collimator aperture
  const tubeLen = compact ? w * 0.13 : w * 0.113;
  const tubeR = compact ? 6.5 : Math.max(9, Math.min(13.5, h * 0.021));
  const beamHW = compact ? 1.8 : 2.6;
  const tIn = refract(dIn, nL, 1 / GLASS_N);
  const X = hitLine(E, tIn, A, C); // exit point of the central ray
  const tOut = refract(tIn, mul(nR, -1), GLASS_N);
  const incidence = Math.acos(-dot(nL, dIn));
  const span = compact ? 6 : s * 0.068; // exit segment half-length along the exit face (exaggerated dispersion)
  const Xtop = sub(X, mul(faceR, span)); // red leaves here (least deviated)
  const Xbot = add(X, mul(faceR, span)); // blue leaves here (most deviated)

  /* bench */
  const railY = compact ? h * 0.865 : h * 0.855;
  const tableY = compact ? h * 0.63 : h * 0.6;
  const railX0 = w * 0.022;
  const railX1 = w * 0.978;

  /* graduated screen (the "ruler") */
  const cardW = compact ? 24 : Math.max(34, Math.min(48, w * 0.048));
  const cardX = compact ? w * 0.7 : w * 0.765;
  const bandTop = Math.max(Xtop.y + (compact ? 10 : 16), compact ? h * 0.26 : h * 0.26);
  const bandBot = railY - (compact ? 30 : 46);
  const cardTop = bandTop - (compact ? 8 : 12);
  const cardBot = bandBot + (compact ? 8 : 12);

  /* labels column */
  const labelX = cardX + cardW + (compact ? 10 : 34);
  const labelW = Math.max(60, w - labelX - (compact ? 6 : 16));
  const labelH = compact ? 30 : 42;

  /* stands */
  const tubeMid = sub(C0, mul(dIn, tubeLen * 0.52));
  const colPostX = tubeMid.x;
  const colPostTop = tubeMid.y + tubeR + 3;
  const discY = B.y + (compact ? 3 : 5);
  const discRx = s * 0.47;
  const discRy = Math.max(3, s * 0.045);

  return {
    compact,
    w,
    h,
    s,
    A,
    B,
    C,
    depth,
    nL,
    nR,
    faceR,
    E,
    dIn,
    C0,
    tubeLen,
    tubeR,
    beamHW,
    rise: RISE,
    tIn,
    tOut,
    X,
    Xtop,
    Xbot,
    incidence,
    railY,
    tableY,
    railX0,
    railX1,
    cardX,
    cardW,
    cardTop,
    cardBot,
    bandTop,
    bandBot,
    labelX,
    labelW,
    labelH,
    colPostX,
    colPostTop,
    discY,
    discRx,
    discRy,
  };
}
export type Geo = ReturnType<typeof plateGeo>;

/** y on the screen for a cumulative share u (0 = bottom = 0 %, 1 = top = 100 %), with the stack risen by `rise`. */
export const yOnCard = (G: Geo, u: number, rise = 1) => G.bandBot - u * rise * (G.bandBot - G.bandTop);
