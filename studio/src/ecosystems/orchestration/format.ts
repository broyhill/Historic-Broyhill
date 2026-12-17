// Number and time formatting used across Pitchlark (changing figures always use tabular numerals).

/** $370,000 */
export const money = (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(Math.round(v)).toLocaleString("en-US")}`;

/** $370k · $1.24M */
export const moneyShort = (v: number) => {
  const a = Math.abs(v);
  const s = v < 0 ? "−" : "";
  if (a >= 999_500) return `${s}$${(a / 1e6).toFixed(2).replace(/\.?0+$/, "")}M`;
  if (a >= 1000) return `${s}$${Math.round(a / 1000)}k`;
  return `${s}$${Math.round(a)}`;
};

export const int = (v: number) => Math.round(v).toLocaleString("en-US");
export const pct = (v: number, digits = 0) => `${(v * 100).toFixed(digits)}%`;

/** Minutes since midnight → "14:32" (wraps around the day). */
export const hhmm = (min: number) => {
  const m = ((Math.floor(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** UTC offset in hours → "UTC−5" / "UTC+5:30". */
export const utcLabel = (off: number) => {
  if (off === 0) return "UTC";
  const s = off < 0 ? "−" : "+";
  const a = Math.abs(off);
  const h = Math.floor(a);
  const m = Math.round((a - h) * 60);
  return `UTC${s}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}`;
};
