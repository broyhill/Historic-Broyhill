import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { buildLeadWhere, LEAD_SELECT } from "@/lib/leads-query";
import { leadExtras, leadTags } from "@/lib/lead-extras";

// Lead directory for the Operations Console. Auth is enforced by middleware
// (every /api/admin/* path requires an admin session).
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const where = buildLeadWhere({
      q: searchParams.get("q"),
      track: searchParams.get("track"),
      status: searchParams.get("status"),
      gap: searchParams.get("gap"),
      business: searchParams.get("business"),
      tag: searchParams.get("tag"),
    });

    // The rows the table shows, plus the distinct values that populate the
    // filter dropdowns (computed over the whole table, not just this page,
    // so the filters stay stable as you narrow the search).
    const [leads, trackRows, statusRows, businesses, taggedRows] = await Promise.all([
      prisma.leadProfile.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 1000,
        select: LEAD_SELECT,
      }),
      prisma.leadProfile.findMany({ distinct: ["primaryTrack"], select: { primaryTrack: true }, orderBy: { primaryTrack: "asc" } }),
      prisma.leadProfile.findMany({ distinct: ["leadStatus"], select: { leadStatus: true }, orderBy: { leadStatus: "asc" } }),
      prisma.businessProfile.findMany({ select: { id: true, businessName: true }, orderBy: { businessName: "asc" } }),
      // Every lead that carries a tag list, to build the tag filter's choices.
      prisma.leadProfile.findMany({
        where: { customFields: { path: ["tags"], not: Prisma.AnyNull } },
        select: { customFields: true },
      }),
    ]);

    const tagSet = new Set<string>();
    for (const row of taggedRows) {
      const tags = (row.customFields as Record<string, unknown> | null)?.tags;
      if (Array.isArray(tags)) for (const t of tags) if (typeof t === "string" && t.trim()) tagSet.add(t.trim());
    }

    return NextResponse.json({
      success: true,
      // The directory only needs the address, link and tag details, so the
      // rest of each lead's customFields stays on the profile endpoint.
      leads: leads.map((l) => ({ ...l, customFields: { ...leadExtras(l.customFields), tags: leadTags(l.customFields) } })),
      tracks: trackRows.map((r) => r.primaryTrack).filter(Boolean),
      statuses: statusRows.map((r) => r.leadStatus).filter(Boolean),
      tags: Array.from(tagSet).sort((a, b) => a.localeCompare(b)),
      businesses,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
