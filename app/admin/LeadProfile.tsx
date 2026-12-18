"use client";
import { ReactNode, useCallback, useEffect, useState } from "react";

// One lead's profile — opened by clicking a row in the Leads table.
// Header: photo placeholder + identity. Left column: contact info, socials,
// microsegment, tags, and enrichment modules (LinkedIn bio, work history,
// relationships, awards, affinities, client history) — every module is
// editable inline; saves merge into lead.customFields via PATCH.
// Right column: newsfeed timeline of every marketing touch and the lead's
// response (sent, RSVP, contract, unopened, call-back, etc.).

interface TimelineRow { at: string; kind: "activity" | "journey" | "send"; label: string; detail: string; }
interface LeadScoreData {
  total: number; tier: "Hot" | "Warm" | "Cool" | "Cold"; fit: number; engagement: number;
  breakdown: { fit: { label: string; pts: number }[]; engagement: { label: string; pts: number }[] };
}
interface ProfileData { lead: any; timeline: TimelineRow[]; score?: LeadScoreData; }

const TIER_CHIP: Record<string, string> = {
  Hot: "bg-red-100 text-red-800",
  Warm: "bg-amber-100 text-amber-800",
  Cool: "bg-info/15 text-info",
  Cold: "bg-line text-muted",
};

const KIND_CHIP: Record<string, string> = {
  send: "bg-navy text-white",
  journey: "bg-info/15 text-info",
  activity: "bg-line text-muted",
};

const RESPONSE_LABELS: [RegExp, string][] = [
  [/rsvp/i, "RSVP"],
  [/contract/i, "Contract"],
  [/unopened|not.?opened/i, "Unopened"],
  [/call.?back|recalled/i, "Called back"],
  [/sent|published/i, "Campaign sent"],
];

function responseLabel(t: TimelineRow): string {
  const hay = `${t.label} ${t.detail}`;
  for (const [re, label] of RESPONSE_LABELS) if (re.test(hay)) return label;
  return t.label;
}

const inputCls = "w-full text-[13px] px-2 py-1.5 border border-line rounded bg-white text-ink";

// One module with an Edit toggle. Lists edit one value per line; strings edit
// a textarea. Save merges {key: value} into customFields (empty = deletes).
function EditableModule({ title, empty, listKey, value, isList, render, saving, onSave }: {
  title: string; empty: string; listKey: string;
  value: unknown; isList: boolean;
  render: () => ReactNode;
  saving: boolean;
  onSave: (key: string, value: unknown) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const has = isList ? Array.isArray(value) && value.length > 0 : Boolean(value);

  const start = () => {
    setText(isList ? (Array.isArray(value) ? value.map((v: any) => typeof v === "string" ? v : JSON.stringify(v)).join("\n") : "")
                  : String(value ?? ""));
    setEditing(true);
  };
  const save = async () => {
    const lines = text.split("\n").map((s) => s.trim()).filter(Boolean);
    await onSave(listKey, isList ? (lines.length ? lines : null) : (text.trim() || null));
    setEditing(false);
  };

  return (
    <section className="ibox"><div className="ibox-content">
      <div className="flex items-center justify-between mb-1.5">
        <h4 className="text-[12px] font-semibold text-muted uppercase tracking-wide">{title}</h4>
        {!editing && <button onClick={start} disabled={saving} className="text-[11px] text-info hover:underline disabled:opacity-60">Edit</button>}
      </div>
      {editing ? (
        <div className="space-y-2">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={isList ? 4 : 3}
            className={inputCls} placeholder={isList ? "One per line" : ""} aria-label={`Edit ${title}`} />
          {isList && <p className="text-[11px] text-subtle">One value per line.</p>}
          <div className="flex gap-2">
            <button onClick={save} disabled={saving} className="px-3 py-1.5 bg-accent text-white rounded text-[12px] font-semibold disabled:opacity-60">Save</button>
            <button onClick={() => setEditing(false)} disabled={saving} className="px-3 py-1.5 border border-line rounded text-[12px] text-muted">Cancel</button>
          </div>
        </div>
      ) : has ? render() : <p className="text-[12.5px] text-subtle italic">{empty}</p>}
    </div></section>
  );
}

export default function LeadProfile({ leadId, onClose }: { leadId: string; onClose: () => void }) {
  const [data, setData] = useState<ProfileData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/leads/profile?id=${leadId}`, { cache: "no-store" });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Could not load the profile.");
      setData(d);
    } catch (e: any) { setError(e.message); }
  }, [leadId]);
  useEffect(() => { load(); }, [load]);

  const saveField = useCallback(async (key: string, value: unknown) => {
    setSaving(true); setError(null);
    try {
      const res = await fetch("/api/admin/leads/profile", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leadId, customFields: { [key]: value } }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Save failed.");
      await load();
    } catch (e: any) { setError(e.message); } finally { setSaving(false); }
  }, [leadId, load]);

  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const saveEmail = useCallback(async () => {
    if (emailDraft === null) return;
    setSaving(true); setError(null);
    try {
      const res = await fetch("/api/admin/leads/profile", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leadId, email: emailDraft }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Save failed.");
      setEmailDraft(null);
      await load();
    } catch (e: any) { setError(e.message); } finally { setSaving(false); }
  }, [emailDraft, leadId, load]);

  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const saveName = useCallback(async () => {
    if (nameDraft === null) return;
    setSaving(true); setError(null);
    try {
      const res = await fetch("/api/admin/leads/profile", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leadId, name: nameDraft }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Save failed.");
      setNameDraft(null);
      await load();
    } catch (e: any) { setError(e.message); } finally { setSaving(false); }
  }, [nameDraft, leadId, load]);

  // Company, city and state: corrected together. Only a field that was changed
  // to a non-empty value is sent, so an edit never blanks what is on file.
  const [orgDraft, setOrgDraft] = useState<{ company: string; city: string; state: string } | null>(null);
  const saveOrg = useCallback(async (current: { company?: string | null; city?: string | null; state?: string | null }) => {
    if (orgDraft === null) return;
    const changes: Record<string, string> = {};
    for (const key of ["company", "city", "state"] as const) {
      const next = orgDraft[key].trim();
      if (next && next !== (current[key] || "")) changes[key] = next;
    }
    if (Object.keys(changes).length === 0) { setOrgDraft(null); return; }
    setSaving(true); setError(null);
    try {
      const res = await fetch("/api/admin/leads/profile", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: leadId, ...changes }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Save failed.");
      setOrgDraft(null);
      await load();
    } catch (e: any) { setError(e.message); } finally { setSaving(false); }
  }, [orgDraft, leadId, load]);

  const removeLead = useCallback(async (email: string) => {
    if (!window.confirm(`Delete ${email} from the contact list? Their activity history goes too. This cannot be undone.`)) return;
    setSaving(true); setError(null);
    try {
      const res = await fetch(`/api/admin/leads/profile?id=${encodeURIComponent(leadId)}&email=${encodeURIComponent(email)}`, { method: "DELETE" });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Delete failed.");
      onClose();
    } catch (e: any) { setError(e.message); } finally { setSaving(false); }
  }, [leadId, onClose]);

  const l = data?.lead;
  const cf = (l?.customFields && typeof l.customFields === "object" && !Array.isArray(l.customFields) ? l.customFields : {}) as Record<string, any>;
  const initials = [l?.firstName, l?.lastName].filter(Boolean).map((s: string) => s[0]).join("").toUpperCase()
    || (l?.name ? l.name.split(" ").map((w: string) => w[0]).slice(0, 2).join("").toUpperCase() : "?");

  const socials: { label: string; url: string }[] = [
    l?.linkedinId ? { label: "LinkedIn", url: /^https?:/.test(l.linkedinId) ? l.linkedinId : `https://www.linkedin.com/in/${l.linkedinId}` } : null,
    cf.facebookUrl ? { label: "Facebook", url: cf.facebookUrl } : null,
    cf.instagramUrl ? { label: "Instagram", url: cf.instagramUrl } : null,
    cf.twitterUrl ? { label: "X / Twitter", url: cf.twitterUrl } : null,
    cf.websiteUrl ? { label: "Website", url: cf.websiteUrl } : null,
    cf.tiktokUrl ? { label: "TikTok", url: cf.tiktokUrl } : null,
    cf.pinterestUrl ? { label: "Pinterest", url: cf.pinterestUrl } : null,
    cf.youtubeUrl ? { label: "YouTube", url: cf.youtubeUrl } : null,
  ].filter(Boolean) as { label: string; url: string }[];

  const chips = (items: string[]) => (
    <div className="flex flex-wrap gap-1.5">{items.map((a, i) => <span key={i} className="px-2 py-0.5 rounded-full border border-line text-[11.5px] text-muted">{a}</span>)}</div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/40 p-4 md:p-8" role="dialog" aria-modal="true" aria-label="Lead profile" onClick={onClose}>
      <div className="w-full max-w-5xl bg-canvas border border-line rounded-lg shadow-2xl overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-4 p-5 bg-white border-b border-line sticky top-0 z-10">
          <div className="h-20 w-20 rounded-full bg-navy text-cream flex items-center justify-center text-2xl font-serif shrink-0" aria-label="Photo placeholder">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            {nameDraft === null ? (
              <h2 className="text-xl font-semibold text-ink font-serif">
                {l ? ([l.salutation, l.firstName, l.middleName, l.lastName].filter(Boolean).join(" ") || l.name || l.email) : "Loading…"}
                {l && (
                  <button type="button" onClick={() => setNameDraft([l.salutation, l.firstName, l.middleName, l.lastName].filter(Boolean).join(" ") || l.name || "")}
                    className="ml-2 align-middle font-sans text-[12px] font-normal text-subtle underline hover:text-ink">Change</button>
                )}
              </h2>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); saveName(); }} className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="lead-name">Name</label>
                <input id="lead-name" type="text" required autoFocus maxLength={200} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)}
                  className="min-w-0 flex-1 rounded border border-line px-2 py-1 text-[15px] text-ink" />
                <button type="submit" disabled={saving} className="rounded bg-accent px-2.5 py-1 text-[12px] font-semibold text-white disabled:opacity-60">Save</button>
                <button type="button" onClick={() => { setNameDraft(null); setError(null); }} className="text-[12px] text-subtle underline hover:text-ink">Cancel</button>
              </form>
            )}
            {orgDraft === null ? (
              <p className="text-[13px] text-muted">
                {[l?.company, [l?.city, l?.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || "No company or location on file"}
                {l && (
                  <button type="button" onClick={() => setOrgDraft({ company: l.company || "", city: l.city || "", state: l.state || "" })}
                    className="ml-2 text-[12px] text-subtle underline hover:text-ink">Change</button>
                )}
              </p>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); if (l) saveOrg(l); }} className="mt-1 flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="lead-company">Company</label>
                <input id="lead-company" type="text" maxLength={200} placeholder="Company" value={orgDraft.company} onChange={(e) => setOrgDraft({ ...orgDraft, company: e.target.value })}
                  className="min-w-0 flex-[2] rounded border border-line px-2 py-1 text-[13px] text-ink" />
                <label className="sr-only" htmlFor="lead-city">City</label>
                <input id="lead-city" type="text" maxLength={200} placeholder="City" value={orgDraft.city} onChange={(e) => setOrgDraft({ ...orgDraft, city: e.target.value })}
                  className="min-w-0 flex-1 rounded border border-line px-2 py-1 text-[13px] text-ink" />
                <label className="sr-only" htmlFor="lead-state">State</label>
                <input id="lead-state" type="text" maxLength={40} placeholder="State" value={orgDraft.state} onChange={(e) => setOrgDraft({ ...orgDraft, state: e.target.value })}
                  className="w-20 rounded border border-line px-2 py-1 text-[13px] text-ink" />
                <button type="submit" disabled={saving} className="rounded bg-accent px-2.5 py-1 text-[12px] font-semibold text-white disabled:opacity-60">Save</button>
                <button type="button" onClick={() => { setOrgDraft(null); setError(null); }} className="text-[12px] text-subtle underline hover:text-ink">Cancel</button>
              </form>
            )}
            <div className="flex gap-2 mt-1.5 flex-wrap">
              {l?.leadStatus && <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium tracking-wider bg-line text-muted">{l.leadStatus}</span>}
              {l?.primaryTrack && <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium tracking-wider bg-accent/15 text-accent">{l.primaryTrack}</span>}
              {data?.score && (
                <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider ${TIER_CHIP[data.score.tier]}`}>
                  {data.score.total} · {data.score.tier}
                </span>
              )}
            </div>
          </div>
          <button onClick={onClose} className="text-muted hover:text-ink text-xl leading-none px-2" aria-label="Close profile">✕</button>
        </div>

        {error && <p className="p-5 text-[13px] text-red-600" role="alert">{error}</p>}
        {!data && !error && <p className="p-5 text-[13px] text-subtle">Loading profile…</p>}

        {l && (
          <div className="grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 p-5">
            <div className="space-y-4">
              <section className="ibox"><div className="ibox-content">
                <h4 className="text-[12px] font-semibold text-muted uppercase tracking-wide mb-1.5">Contact</h4>
                <ul className="text-[13px] space-y-1">
                  {emailDraft === null ? (
                    <li className="flex flex-wrap items-center gap-x-2">
                      <a href={`mailto:${l.email}`} className="text-info hover:underline break-all">{l.email}</a>
                      <button type="button" onClick={() => setEmailDraft(l.email)} className="text-[12px] text-subtle underline hover:text-ink">Change</button>
                    </li>
                  ) : (
                    <li>
                      <form onSubmit={(e) => { e.preventDefault(); saveEmail(); }} className="flex flex-wrap items-center gap-2">
                        <label className="sr-only" htmlFor="lead-email">Email</label>
                        <input id="lead-email" type="email" required autoFocus value={emailDraft} onChange={(e) => setEmailDraft(e.target.value)}
                          className="min-w-0 flex-1 rounded border border-line px-2 py-1 text-[13px] text-ink" />
                        <button type="submit" disabled={saving} className="rounded bg-accent px-2.5 py-1 text-[12px] font-semibold text-white disabled:opacity-60">Save</button>
                        <button type="button" onClick={() => { setEmailDraft(null); setError(null); }} className="text-[12px] text-subtle underline hover:text-ink">Cancel</button>
                      </form>
                    </li>
                  )}
                  {l.phone && <li><a href={`tel:${l.phone}`} className="text-ink">{l.phone}</a></li>}
                  {l.companyLinkedin && <li><a href={l.companyLinkedin} target="_blank" rel="noopener noreferrer" className="text-info hover:underline">Company LinkedIn ↗</a></li>}
                  {l.leadSource && <li className="text-subtle">Source: {l.leadSource}</li>}
                  {l.estimatedValue != null && <li className="text-subtle">Est. value ${l.estimatedValue.toLocaleString()}</li>}
                </ul>
                <button type="button" disabled={saving} onClick={() => removeLead(l.email)} className="mt-3 text-[12px] text-red-700 underline hover:text-red-900 disabled:opacity-50">Delete this contact</button>
              </div></section>

              {data.score && (
                <section className="ibox"><div className="ibox-content">
                  <div className="flex items-center justify-between mb-1.5">
                    <h4 className="text-[12px] font-semibold text-muted uppercase tracking-wide">Rating</h4>
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${TIER_CHIP[data.score.tier]}`}>{data.score.total} · {data.score.tier}</span>
                  </div>
                  <p className="text-[12px] text-subtle mb-2">Fit {data.score.fit}/50 · Engagement {data.score.engagement}/50</p>
                  <ul className="text-[12px] space-y-0.5">
                    {[...data.score.breakdown.fit, ...data.score.breakdown.engagement].slice(0, 12).map((b, i) => (
                      <li key={i} className="flex justify-between">
                        <span className="text-muted">{b.label}</span>
                        <span className={b.pts >= 0 ? "text-success" : "text-red-600"}>{b.pts > 0 ? "+" : ""}{b.pts}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-subtle mt-2">Fit rewards a complete, enriched record; engagement rewards recent responses and decays after 90 days silent.</p>
                </div></section>
              )}

              <EditableModule title="Microsegment" empty="No microsegment assigned yet." listKey="microsegment"
                value={cf.microsegment} isList saving={saving} onSave={saveField}
                render={() => chips(cf.microsegment)} />

              <EditableModule title="Tags" empty="No tags assigned." listKey="tags"
                value={cf.tags} isList saving={saving} onSave={saveField}
                render={() => chips(cf.tags)} />

              <section className="ibox"><div className="ibox-content">
                <h4 className="text-[12px] font-semibold text-muted uppercase tracking-wide mb-1.5">Social media</h4>
                {socials.length ? (
                  <ul className="text-[13px] space-y-1">{socials.map((s) => <li key={s.label}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-info hover:underline">{s.label} ↗</a></li>)}</ul>
                ) : <p className="text-[12.5px] text-subtle italic">No social profiles linked yet — enrichment will fill these.</p>}
              </div></section>

              <EditableModule title="LinkedIn bio" empty="Not enriched yet — run Find people / enrichment to pull the bio."
                listKey="linkedinBio" value={cf.linkedinBio} isList={false} saving={saving} onSave={saveField}
                render={() => <p className="text-[13px] text-ink whitespace-pre-line">{cf.linkedinBio}</p>} />

              <EditableModule title="Work history" empty="No work history on file yet. One role per line: Title — Company (years)."
                listKey="workHistory" value={cf.workHistory} isList saving={saving} onSave={saveField}
                render={() => <ul className="text-[13px] space-y-1">{cf.workHistory.map((w: any, i: number) => <li key={i} className="text-ink">{typeof w === "string" ? w : [w.title, w.company].filter(Boolean).join(" — ")}{w.years ? ` (${w.years})` : ""}</li>)}</ul>} />

              <EditableModule title="Network relationships" empty="No known relationships mapped yet. One per line: Name — relationship."
                listKey="relationships" value={cf.relationships} isList saving={saving} onSave={saveField}
                render={() => <ul className="text-[13px] space-y-1">{cf.relationships.map((r: any, i: number) => <li key={i} className="text-ink">{typeof r === "string" ? r : [r.name, r.relation].filter(Boolean).join(" — ")}</li>)}</ul>} />

              <EditableModule title="Client history with Historic Broyhill" empty="No bookings, events or contracts on file yet. One per line."
                listKey="clientHistory" value={cf.clientHistory} isList saving={saving} onSave={saveField}
                render={() => <ul className="text-[13px] space-y-1">{cf.clientHistory.map((h: any, i: number) => <li key={i} className="text-ink">{typeof h === "string" ? h : [h.date, h.label].filter(Boolean).join(" — ")}</li>)}</ul>} />

              <EditableModule title="Awards & recognitions" empty="No awards recorded yet. One per line."
                listKey="awards" value={cf.awards} isList saving={saving} onSave={saveField}
                render={() => <ul className="text-[13px] space-y-1">{cf.awards.map((a: any, i: number) => <li key={i} className="text-ink">{typeof a === "string" ? a : [a.title, a.year].filter(Boolean).join(" — ")}</li>)}</ul>} />

              <EditableModule title="Affinities — local" empty="No local affinities tagged yet."
                listKey="affinitiesLocal" value={cf.affinitiesLocal} isList saving={saving} onSave={saveField}
                render={() => chips(cf.affinitiesLocal)} />

              <EditableModule title="Affinities — statewide" empty="No statewide affinities tagged yet."
                listKey="affinitiesState" value={cf.affinitiesState} isList saving={saving} onSave={saveField}
                render={() => chips(cf.affinitiesState)} />

              {l.notes && (
                <section className="ibox"><div className="ibox-content">
                  <h4 className="text-[12px] font-semibold text-muted uppercase tracking-wide mb-1.5">Notes</h4>
                  <p className="text-[13px] text-ink whitespace-pre-line">{l.notes}</p>
                </div></section>
              )}
            </div>

            <div>
              <section className="ibox"><div className="ibox-content">
                <h4 className="text-[12px] font-semibold text-muted uppercase tracking-wide mb-3">Marketing timeline</h4>
                {data.timeline.length === 0 ? (
                  <p className="text-[12.5px] text-subtle italic">No campaigns or touches recorded yet — the feed fills in as journeys and sends reach this lead.</p>
                ) : (
                  <ol className="relative border-l border-line ml-1.5 space-y-4">
                    {data.timeline.map((t, i) => (
                      <li key={i} className="ml-4">
                        <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full bg-line border border-line" aria-hidden />
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium tracking-wide ${KIND_CHIP[t.kind]}`}>{responseLabel(t)}</span>
                          <time className="text-[11px] text-subtle">{new Date(t.at).toLocaleString()}</time>
                        </div>
                        <p className="text-[12.5px] text-ink mt-0.5">{t.label}{t.detail ? ` — ${t.detail}` : ""}</p>
                      </li>
                    ))}
                  </ol>
                )}
              </div></section>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
