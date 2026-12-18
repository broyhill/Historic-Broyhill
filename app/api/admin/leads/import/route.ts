import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { LEAD_EXTRAS, cleanLeadExtra, cleanTags, leadTags, type LeadExtraKey } from "@/lib/lead-extras";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_TRACK = "Client List";

interface IncomingLead {
  email?: string;
  name?: string | null;
  company?: string | null;
  phone?: string | null;
  linkedinId?: string | null;
  city?: string | null;
  state?: string | null;
  // New rows only: the interest, status and source to file the lead under.
  track?: string | null;
  status?: string | null;
  source?: string | null;
  notes?: string | null;
  // Address and social details, keyed as in lib/lead-extras.ts.
  extras?: Partial<Record<LeadExtraKey, string | null>> | null;
  // Tags to add to the lead (e.g. ["Event Planner"]); existing tags are kept.
  tags?: string[] | null;
}

// A short plain label (interest, status, source); anything else is dropped.
function label(value: unknown, max = 60): string | null {
  if (typeof value !== "string") return null;
  const v = value.replace(/\s+/g, " ").trim();
  return v && v.length <= max ? v : null;
}

// Bulk importer for the lead directory. Load-only: it upserts LeadProfile
// rows and never stages outreach or calls any AI, so importing a large client
// list can't email anyone. Auth is enforced by the /api/admin middleware.
//
// POST { rows: IncomingLead[], commit: boolean, businessId?: string }
//   commit=false -> dry run: returns counts only, writes nothing
//   commit=true  -> upserts and returns the same counts
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rows: IncomingLead[] = Array.isArray(body.rows) ? body.rows : [];
    const commit = body.commit === true;
    const businessId = typeof body.businessId === "string" ? body.businessId : "broyhill-01";

    if (rows.length === 0) return NextResponse.json({ error: "No rows provided" }, { status: 400 });
    if (rows.length > 20000) return NextResponse.json({ error: "Too many rows (limit 20,000 per import)" }, { status: 413 });

    const business = await prisma.businessProfile.findUnique({ where: { id: businessId } });
    if (!business) return NextResponse.json({ error: `Business '${businessId}' not found` }, { status: 404 });

    // Normalize + validate, then dedupe within the file (last occurrence wins)
    let skipped = 0;
    const byEmail = new Map<string, IncomingLead & { email: string }>();
    for (const r of rows) {
      const email = (r.email || "").trim().toLowerCase();
      if (!EMAIL_RE.test(email)) { skipped++; continue; }
      byEmail.set(email, {
        email,
        name: r.name?.toString().trim() || null,
        company: r.company?.toString().trim() || null,
        phone: r.phone?.toString().trim() || null,
        linkedinId: r.linkedinId?.toString().trim() || null,
        city: label(r.city, 80),
        state: label(r.state, 40),
        track: label(r.track),
        status: label(r.status, 30)?.toUpperCase().replace(/[^A-Z_]/g, "_") || null,
        source: label(r.source, 30)?.toUpperCase().replace(/[^A-Z_]/g, "_") || null,
        notes: typeof r.notes === "string" ? r.notes.trim().slice(0, 5000) || null : null,
        extras: Object.fromEntries(
          LEAD_EXTRAS.map((e) => [e.key, cleanLeadExtra(e.key, r.extras?.[e.key])]).filter(([, v]) => v)
        ),
        tags: cleanTags(r.tags),
      });
    }
    const cleaned = Array.from(byEmail.values());
    if (cleaned.length === 0) {
      return NextResponse.json({ success: true, committed: false, counts: { total: rows.length, toCreate: 0, toUpdate: 0, skipped } });
    }

    // Which of these emails already exist?
    const existing = await prisma.leadProfile.findMany({
      where: { email: { in: cleaned.map((l) => l.email) } },
      select: { email: true, customFields: true, notes: true },
    });
    const existingSet = new Set(existing.map((e) => e.email));
    // Extras merge into whatever the lead already carries; they never replace it.
    const existingFields = new Map(existing.map((e) => [e.email, e.customFields]));
    // Imported notes fill an empty notes field; they never overwrite notes someone wrote.
    const hasNotes = new Set(existing.filter((e) => e.notes && e.notes.trim()).map((e) => e.email));
    const mergedFields = (l: (typeof cleaned)[number]): Prisma.InputJsonValue | undefined => {
      const extras = (l.extras || {}) as Record<string, string>;
      const tags = l.tags || [];
      if (Object.keys(extras).length === 0 && tags.length === 0) return undefined;
      const prev = existingFields.get(l.email);
      const base = prev && typeof prev === "object" && !Array.isArray(prev) ? (prev as Record<string, unknown>) : {};
      const merged: Record<string, unknown> = { ...base, ...extras };
      if (tags.length) merged.tags = cleanTags([...leadTags(prev), ...tags]);
      return merged as Prisma.InputJsonValue;
    };
    const toCreate = cleaned.filter((l) => !existingSet.has(l.email)).length;
    const toUpdate = cleaned.length - toCreate;

    const counts = { total: rows.length, toCreate, toUpdate, skipped };

    if (!commit) {
      return NextResponse.json({ success: true, committed: false, counts });
    }

    // Upsert in chunks. On update we only overwrite a field when the import
    // actually supplies a value, so re-importing never blanks out good data or
    // changes a lead's track/score/status set by the real capture flow.
    const CHUNK = 100;
    for (let i = 0; i < cleaned.length; i += CHUNK) {
      const slice = cleaned.slice(i, i + CHUNK);
      await prisma.$transaction(
        slice.map((l) =>
          prisma.leadProfile.upsert({
            where: { email: l.email },
            update: {
              ...(l.name ? { name: l.name } : {}),
              ...(l.company ? { company: l.company } : {}),
              ...(l.phone ? { phone: l.phone } : {}),
              ...(l.linkedinId ? { linkedinId: l.linkedinId } : {}),
              ...(l.city ? { city: l.city } : {}),
              ...(l.state ? { state: l.state } : {}),
              ...(l.notes && !hasNotes.has(l.email) ? { notes: l.notes } : {}),
              ...(mergedFields(l) ? { customFields: mergedFields(l) } : {}),
            },
            create: {
              businessId: business.id,
              email: l.email,
              name: l.name,
              company: l.company,
              phone: l.phone,
              linkedinId: l.linkedinId,
              city: l.city,
              state: l.state,
              notes: l.notes,
              ...(mergedFields(l) ? { customFields: mergedFields(l) } : {}),
              leadScore: 0,
              leadStatus: l.status || "CLIENT",
              primaryTrack: l.track || DEFAULT_TRACK,
              leadSource: l.source || "IMPORT",
            },
          })
        )
      );
    }

    return NextResponse.json({ success: true, committed: true, counts });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
