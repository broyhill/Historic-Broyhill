import { prisma } from "@/lib/prisma";
import { buildLeadWhere, LEAD_SELECT } from "@/lib/leads-query";
import { LEAD_EXTRAS, leadExtras, leadTags } from "@/lib/lead-extras";

// RFC 4180 field: wrap in quotes and double any internal quotes whenever the
// value contains a comma, quote, or newline. Null/undefined become empty.
function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let s = String(value);
  // A text cell that a spreadsheet would run as a formula gets a leading
  // apostrophe so it opens as text. Plain phone numbers and negative numbers
  // (which also start with + or -) are left alone.
  // Leading whitespace is ignored for the test, since a spreadsheet ignores it too.
  const lead = s.replace(/^\s+/, "");
  if (typeof value === "string" && (/^[=@]/.test(lead) || (/^[+-]/.test(lead) && !/^[+-][\d\s().-]*$/.test(lead)))) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const HEADERS = [
  "Salutation", "First Name", "Middle Name", "Last Name", "Full Name",
  "Company", "Email", "Phone", "LinkedIn", "Company LinkedIn",
  "City", "State", "Score", "Status", "Interest", "Source", "Est. Value", "Captured",
  ...LEAD_EXTRAS.map((e) => e.label),
  "Tags",
];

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

    const leads = await prisma.leadProfile.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 5000,
      select: LEAD_SELECT,
    });

    const rows = leads.map((l) => {
      const extras = leadExtras(l.customFields);
      return [
        l.salutation, l.firstName, l.middleName, l.lastName, l.name,
        l.company, l.email, l.phone, l.linkedinId, l.companyLinkedin,
        l.city, l.state, l.leadScore, l.leadStatus, l.primaryTrack, l.leadSource,
        l.estimatedValue, l.createdAt.toISOString(),
        ...LEAD_EXTRAS.map((e) => extras[e.key]),
        leadTags(l.customFields).join("; "),
      ].map(csvCell).join(",");
    });

    // Prepend a UTF-8 BOM so Excel opens accented names correctly.
    const csv = "﻿" + [HEADERS.join(","), ...rows].join("\r\n");
    const stamp = new Date().toISOString().slice(0, 10);

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="historic-broyhill-leads-${stamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error: any) {
    return new Response(`Export failed: ${error.message}`, { status: 500 });
  }
}
