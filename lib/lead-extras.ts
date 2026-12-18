// Address and social details that live in LeadProfile.customFields rather than
// in their own columns. One list, shared by the importer, the lead directory
// and the CSV export, so all three agree on the keys and their order.
export const LEAD_EXTRAS = [
  { key: "streetAddress", label: "Street Address", url: false },
  { key: "zip", label: "ZIP", url: false },
  { key: "county", label: "County", url: false },
  { key: "websiteUrl", label: "Website", url: true },
  { key: "instagramUrl", label: "Instagram", url: true },
  { key: "facebookUrl", label: "Facebook", url: true },
  { key: "tiktokUrl", label: "TikTok", url: true },
  { key: "pinterestUrl", label: "Pinterest", url: true },
  { key: "youtubeUrl", label: "YouTube", url: true },
  { key: "twitterUrl", label: "X / Twitter", url: true },
] as const;

export type LeadExtraKey = (typeof LEAD_EXTRAS)[number]["key"];

// Read the extras out of a customFields value of unknown shape. Only strings
// come back; anything else (or a missing key) is an empty string.
export function leadExtras(customFields: unknown): Record<LeadExtraKey, string> {
  const cf = customFields && typeof customFields === "object" && !Array.isArray(customFields)
    ? (customFields as Record<string, unknown>) : {};
  const out = {} as Record<LeadExtraKey, string>;
  for (const { key } of LEAD_EXTRAS) out[key] = typeof cf[key] === "string" ? (cf[key] as string) : "";
  return out;
}

// Clean one incoming extra. Links must be plain http(s) addresses; text is
// trimmed and capped. Returns "" for anything unusable.
export function cleanLeadExtra(key: LeadExtraKey, value: unknown): string {
  if (typeof value !== "string") return "";
  const v = value.trim();
  if (!v || v.length > 300) return "";
  const def = LEAD_EXTRAS.find((e) => e.key === key);
  if (def?.url) return /^https?:\/\/[^\s<>"']+$/i.test(v) ? v : "";
  return v;
}

// The lead's tag list (customFields.tags), as clean strings.
export function leadTags(customFields: unknown): string[] {
  const cf = customFields && typeof customFields === "object" && !Array.isArray(customFields)
    ? (customFields as Record<string, unknown>) : {};
  return Array.isArray(cf.tags) ? cf.tags.filter((t): t is string => typeof t === "string" && !!t.trim()).map((t) => t.trim()) : [];
}

// Clean an incoming tag list: short plain labels, no duplicates, at most 20.
export function cleanTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const t of value) {
    if (typeof t !== "string") continue;
    const v = t.replace(/\s+/g, " ").trim();
    if (v && v.length <= 40 && !out.some((o) => o.toLowerCase() === v.toLowerCase())) out.push(v);
    if (out.length === 20) break;
  }
  return out;
}
