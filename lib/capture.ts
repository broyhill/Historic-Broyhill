import { NextResponse } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { claudeEnabled, claudeJson } from '@/lib/ai';

const EMAIL_SIGNATURE = 'Warm regards,\nHistoric Broyhill Concierge Team\ned@broyhill.net';

// Shared by the public capture form route and the authenticated capture webhook
export async function processCapture(body: any) {
  try {
    const businessId = body.business_id || 'broyhill-01';
    const email = body.email?.trim().toLowerCase();
    const name = `${body.first_name || ''} ${body.last_name || ''}`.trim() || body.name || 'Valued Contact';
    const phone = body.phone || null;
    const company = body.company || name;
    const notes = body.notes || '';
    const tags = Array.isArray(body.tags) ? body.tags.join(', ') : (body.tags || '');
    const linkedinId = body.linkedin_id?.trim() || null;

    if (!email) {
      return NextResponse.json({ error: 'Missing email' }, { status: 400 });
    }

    const business = await prisma.businessProfile.findUnique({
      where: { id: businessId }
    });

    if (!business) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 });
    }

    // Default fallback values
    let leadScore = 85;
    let primaryTrack = 'VIP';
    let suggestedDraft = `Subject: Your inquiry with Historic Broyhill\n\nDear ${name},\n\nThank you for reaching out to Historic Broyhill. We have received your inquiry and will follow up shortly with details.\n\n${EMAIL_SIGNATURE}`;

    const aiSystem = `You are an executive outreach director for ${business.businessName}. Available tracks: ${business.marketingTracks.join(', ')}.

Venue facts (use ONLY these; they are the only verified details):
- ${business.businessName} is a 1920s school building in Clemmons, NC (3540 Clemmons Road), converted to offices and event space around 2006.
- Event spaces: Magnolia Room, The Boardrooms, The Dock, The Loft.
Do not state or imply capacities, room sizes, dimensions, seating layouts, amenities, pricing, dates, availability, or any other venue detail not listed above. If the lead asks about such details, say the team will follow up with specifics.

Content rules for the email:
- Never mention internal metadata, CRM tags, lead scores, tracks, scoring rules, or how the inquiry was captured. Never use the words or phrases "VIP", "High Net Worth", "lead score", "NFC", "tap", "webhook", or "track".
- Never include brackets or template placeholders such as "[Your Name]" or "[Phone Number]".
- Do not invent names, titles, or contact details for staff.

Analyze the incoming lead and respond with a JSON object matching this structure:
{
  "leadScore": <integer between 1 and 100 based on intent and commercial fit>,
  "primaryTrack": "<one of the available tracks>",
  "suggestedDraft": "<the complete email as one string, formatted exactly as described below>"
}

suggestedDraft format:
- Line 1 is exactly "Subject: " followed by a compelling, specific subject line.
- Line 2 is blank.
- Then a personalized 2-3 paragraph email body referencing the lead's notes, requested space, and company.
- End the email with exactly this signature and nothing after it:
${EMAIL_SIGNATURE}`;
    const aiUser = `Lead Details:\nName: ${name}\nCompany: ${company}\nLinkedIn: ${linkedinId || 'Not provided'}\nNotes: ${notes}\nInternal tags (for scoring only; never mention): ${tags}`;

    // Claude (preferred when ANTHROPIC_API_KEY is set), with OpenAI as a fallback
    if (claudeEnabled()) {
      try {
        const parsed = await claudeJson({
          system: aiSystem,
          user: aiUser,
          schema: z.object({ leadScore: z.number(), primaryTrack: z.string(), suggestedDraft: z.string() }),
        });
        if (parsed) {
          if (Number.isFinite(parsed.leadScore)) leadScore = Math.min(100, Math.max(1, Math.round(parsed.leadScore)));
          if (business.marketingTracks.includes(parsed.primaryTrack)) primaryTrack = parsed.primaryTrack;
          if (parsed.suggestedDraft.trim()) suggestedDraft = parsed.suggestedDraft;
        }
      } catch (aiErr: any) {
        console.warn('Claude call bypassed:', aiErr.message);
      }
    } else if (process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.includes('your-openai-api-key')) {
      try {
        const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: aiSystem },
              { role: 'user', content: aiUser }
            ],
            temperature: 0.7
          })
        });

        if (aiResponse.ok) {
          const data = await aiResponse.json();
          const content = data.choices?.[0]?.message?.content;
          if (content) {
            const parsed = JSON.parse(content);
            if (parsed.leadScore) leadScore = Number(parsed.leadScore);
            if (parsed.primaryTrack) primaryTrack = parsed.primaryTrack;
            if (parsed.suggestedDraft) suggestedDraft = parsed.suggestedDraft;
          }
        }
      } catch (aiErr: any) {
        console.warn('AI call bypassed:', aiErr.message);
      }
    }

    // Save Lead Profile in Database. A returning contact keeps what the record
    // already holds: the form only overwrites a field it actually supplied, its
    // notes are added under the existing ones, and only the tags inside
    // customFields change (address, social links and enrichment stay).
    const existing = await prisma.leadProfile.findUnique({
      where: { email },
      select: { customFields: true, notes: true },
    });
    const formName = `${body.first_name || ''} ${body.last_name || ''}`.trim() || (typeof body.name === 'string' ? body.name.trim() : '');
    const prevFields = existing?.customFields && typeof existing.customFields === 'object' && !Array.isArray(existing.customFields)
      ? (existing.customFields as Record<string, unknown>) : {};
    // Imported and hand-edited tags are a list; keep it a list and add the
    // form's tags to it. Otherwise tags stay the plain string they always were.
    // Text-message consent is never carried over: an earlier opt-in is dropped
    // from the list, so the contact is opted in only if this form says so.
    const SMS_OPT_IN = /sms\s*opt-?in/i;
    const mergedTags = Array.isArray(prevFields.tags)
      ? Array.from(new Set([
          ...prevFields.tags
            .filter((t): t is string => typeof t === 'string' && !!t.trim())
            .map((t) => t.trim())
            .filter((t) => !SMS_OPT_IN.test(t)),
          ...String(tags).split(',').map((t) => t.trim()).filter(Boolean),
        ]))
      : tags;
    const stamp = new Date().toISOString().slice(0, 10);
    const mergedNotes = existing?.notes?.trim()
      ? `${existing.notes.trim()}\n\n[Inquiry ${stamp}] ${notes}`
      : notes;

    const lead = await prisma.leadProfile.upsert({
      where: { email },
      update: {
        ...(formName ? { name: formName } : {}),
        ...(body.company ? { company } : {}),
        ...(phone ? { phone } : {}),
        ...(linkedinId ? { linkedinId } : {}),
        leadScore,
        primaryTrack,
        ...(notes ? { notes: mergedNotes } : {}),
        customFields: { ...prevFields, tags: mergedTags } as Prisma.InputJsonValue,
      },
      create: {
        businessId: business.id,
        email,
        name,
        company,
        phone,
        linkedinId,
        leadScore,
        primaryTrack,
        leadSource: 'IN_PERSON_NFC',
        notes,
        customFields: { tags }
      }
    });

    // Enroll the lead in every ACTIVE inquiry journey (idempotent; a RUNNING
    // run is not restarted). A journey failure must never break capture.
    try {
      const { enrollLead } = await import('@/lib/journey-runner');
      await enrollLead(lead.id, 'INQUIRY_RECEIVED');
    } catch (journeyErr: any) {
      console.warn('Journey enrollment bypassed:', journeyErr.message);
    }

    // Stage Campaign in AiContentPipeline for Human-in-the-Loop review
    const campaign = await prisma.aiContentPipeline.create({
      data: {
        businessId: business.id,
        channel: 'EMAIL',
        suggestedDraft,
        status: 'PENDING_REVIEW',
        scheduledFor: new Date(),
        // AiContentPipeline has no lead relation; record the recipient for dispatch on approval
        metrics: { leadId: lead.id, recipientEmail: lead.email }
      }
    });

    return NextResponse.json({
      success: true,
      // Echo the name this form sent, never the stored one: the public form
      // must not reveal who an email address belongs to.
      lead: { id: lead.id, email: lead.email, name, score: lead.leadScore },
      stagedCampaignId: campaign.id
    }, { status: 200 });
  } catch (error: any) {
    console.error('Capture error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
