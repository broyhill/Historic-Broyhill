// Number formatting used across Dealflow (figures always use tabular numerals).

/** $370,000 */
export const money = (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(Math.round(v)).toLocaleString("en-US")}`;

/** $370k · $2.74M · $3M */
export const moneyShort = (v: number) => {
  const a = Math.abs(v);
  const s = v < 0 ? "−" : "";
  if (a >= 999_500) return `${s}$${(a / 1e6).toFixed(2).replace(/\.?0+$/, "")}M`;
  if (a >= 1000) return `${s}$${Math.round(a / 1000)}k`;
  return `${s}$${Math.round(a)}`;
};

export const int = (v: number) => Math.round(v).toLocaleString("en-US");
export const pct = (v: number) => `${Math.round(v * 100)}%`;
