/** $412,600 */
export const money = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

/** $412.6k · $1.65M · $940 */
export const moneyShort = (v: number) => {
  const a = Math.abs(v);
  const s = v < 0 ? "−" : "";
  if (a >= 1_000_000) return `${s}$${(a / 1_000_000).toFixed(a >= 10_000_000 ? 1 : 2)}M`;
  if (a >= 10_000) return `${s}$${(a / 1000).toFixed(1)}k`;
  if (a >= 1000) return `${s}$${(a / 1000).toFixed(2)}k`;
  return `${s}$${Math.round(a)}`;
};

/** $29.62 */
export const money2 = (v: number) => `$${v.toFixed(2)}`;

/** 4.21× */
export const roasFmt = (v: number, d = 2) => `${v.toFixed(d)}×`;

export const int = (v: number) => Math.round(v).toLocaleString("en-US");

/** 1.24M · 86.4k · 940 */
export const compact = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1_000_000) return `${(v / 1_000_000).toFixed(2)}M`;
  if (a >= 10_000) return `${(v / 1000).toFixed(1)}k`;
  return int(v);
};

export const pct = (v: number, d = 0) => `${(v * 100).toFixed(d)}%`;

/** +6.2% · −4.1% */
export const signedPct = (v: number, d = 1) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v * 100).toFixed(d)}%`;
