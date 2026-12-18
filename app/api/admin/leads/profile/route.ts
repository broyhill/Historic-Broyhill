import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { computeLeadScore } from "@/lib/lead-score";
import { prisma } from "@/lib/prisma";
import { parseName } from "@/lib/parse-name";

// One lead's profile page: contact fields, enrichment extras carried in
// customFields, plus a merged timeline of everything we did with them —
// lead activities, journey runs and their step log, and published campaign
// sends whose metrics carry this leadId. Auth via /api/admin middleware.
export async function GET(request: Request) {
  try {
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

    const lead = await prisma.leadProfile.findUnique({
      where: { id },
      include: {
        activities: { orderBy: { createdAt: "desc" }, take: 200 },
        journeyRuns: { include: { journey: { select: { name: true } } }, orderBy: { startedAt: "desc" }, take: 50 },
      },
    });
    if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

    // Campaign sends that touched this lead — pipeline items carry the leadId
    // inside metrics when the journey runner publishes a step.
    const sends = await prisma.aiContentPipeline.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 500,
      select: { id: true, channel: true, suggestedDraft: true, publishedAt: true, metrics: true },
    });
    const leadSends = sends.filter((s) => (s.metrics as any)?.leadId === id);

    // Flatten into one descending timeline for the profile newsfeed.
    const timeline = [
      ...lead.activities.map((a) => ({
        at: a.createdAt,
        kind: "activity" as const,
        label: a.activityType,
        detail: a.scoreModifier ? `score ${a.scoreModifier > 0 ? "+" : ""}${a.scoreModifier}` : "",
        meta: a.metadata,
      })),
      ...lead.journeyRuns.flatMap((r) => {
        const events = Array.isArray(r.log) ? r.log : [];
        const rows = events.map((e: any) => ({
          at: new Date(e.at ?? r.startedAt),
          kind: "journey" as const,
          label: `${r.journey?.name ?? "Journey"}: ${e.event ?? "step"}`,
          detail: [e.step, e.reason, e.stagedId].filter(Boolean).join(" · "),
          meta: e,
        }));
        rows.push({
          at: r.startedAt,
          kind: "journey" as const,
          label: `${r.journey?.name ?? "Journey"} started`,
          detail: r.status,
          meta: { status: r.status, stoppedReason: r.stoppedReason },
        });
        return rows;
      }),
      ...leadSends.map((s) => ({
        at: s.publishedAt!,
        kind: "send" as const,
        label: `Campaign sent (${s.channel})`,
        detail: (s.metrics as any)?.deliveryStatus ?? "",
        meta: s.metrics,
      })),
    ]
      .filter((t) => t.at && !isNaN(new Date(t.at).getTime()))
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      .slice(0, 200);

    const score = computeLeadScore(lead, timeline.map((t) => ({ label: t.label, detail: t.detail, at: t.at })));

    return NextResponse.json({ success: true, lead, timeline, score });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Inline edits from the profile modules. PATCH { id, customFields?, notes?, email?, name?, linkedinId?, company?, city?, state? }
// merges the given keys into lead.customFields (null deletes a key) so the
// enrichment modules stay revisable by hand. `email` replaces the contact's
// address; it must be a valid address that no other contact already uses.
// `linkedinId` sets the contact's LinkedIn profile link (the column the lead list
// and export show); it must be a linkedin.com/in/... address, and null clears it.
export async function PATCH(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

    const lead = await prisma.leadProfile.findUnique({ where: { id }, select: { id: true, customFields: true } });
    if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

    const base = (lead.customFields && typeof lead.customFields === "object" && !Array.isArray(lead.customFields))
      ? { ...(lead.customFields as Record<string, unknown>) } : {};
    if (body.customFields && typeof body.customFields === "object" && !Array.isArray(body.customFields)) {
      for (const [k, v] of Object.entries(body.customFields as Record<string, unknown>)) {
        if (v === null) delete base[k]; else base[k] = v;
      }
    }
    let email: string | undefined;
    if (body.email !== undefined) {
      const next = typeof body.email === "string" ? body.email.trim() : "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next) || next.length > 254) {
        return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
      }
      const taken = await prisma.leadProfile.findFirst({
        where: { email: { equals: next, mode: "insensitive" }, NOT: { id } },
        select: { id: true },
      });
      if (taken) return NextResponse.json({ error: "Another contact already uses that email." }, { status: 409 });
      email = next;
    }

    let linkedinId: string | null | undefined;
    if (body.linkedinId !== undefined) {
      if (body.linkedinId === null || body.linkedinId === "") {
        linkedinId = null;
      } else {
        const next = typeof body.linkedinId === "string" ? body.linkedinId.trim() : "";
        if (next.length > 300 || !/^https:\/\/(?:[\w-]+\.)?linkedin\.com\/in\/[\w%._-]+\/?$/i.test(next)) {
          return NextResponse.json({ error: "Enter a LinkedIn profile link (https://www.linkedin.com/in/...)." }, { status: 400 });
        }
        linkedinId = next;
      }
    }

    // `company`, `city` and `state` replace that field; null or "" clears it
    // (used to blank junk values such as the text "null" left by an import).
    const plain: Record<string, string | null> = {};
    for (const key of ["company", "city", "state"] as const) {
      if (body[key] === undefined) continue;
      if (body[key] === null || body[key] === "") { plain[key] = null; continue; }
      const next = typeof body[key] === "string" ? body[key].replace(/\s+/g, " ").trim() : "";
      if (!next || next.length > 200) return NextResponse.json({ error: `Enter a valid ${key}.` }, { status: 400 });
      plain[key] = next;
    }

    // `name` replaces the display name and re-splits it into its parts.
    let nameData: Record<string, string | null> = {};
    if (body.name !== undefined) {
      const next = typeof body.name === "string" ? body.name.replace(/\s+/g, " ").trim() : "";
      if (!next || next.length > 200) return NextResponse.json({ error: "Enter a name." }, { status: 400 });
      const parts = parseName(next);
      nameData = { name: next, salutation: parts.salutation, firstName: parts.firstName, middleName: parts.middleName, lastName: parts.lastName };
    }

    await prisma.leadProfile.update({
      where: { id },
      data: {
        ...(email ? { email } : {}),
        ...(linkedinId !== undefined ? { linkedinId } : {}),
        ...plain,
        ...nameData,
        customFields: base as Prisma.InputJsonValue,
        ...(typeof body.notes === "string" ? { notes: body.notes.slice(0, 5000) } : {}),
      },
    });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Remove one contact. DELETE ?id=...&email=... — the email must match the
// record, so a mistyped id cannot delete someone else. Activities and journey
// runs go with it (ON DELETE CASCADE); nothing else is touched.
export async function DELETE(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const id = params.get("id") || "";
    const email = (params.get("email") || "").trim().toLowerCase();
    if (!id || !email) return NextResponse.json({ error: "id and email required" }, { status: 400 });

    const lead = await prisma.leadProfile.findUnique({ where: { id }, select: { id: true, email: true } });
    if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    if (lead.email.trim().toLowerCase() !== email) {
      return NextResponse.json({ error: "Email does not match this contact." }, { status: 409 });
    }

    await prisma.leadProfile.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
