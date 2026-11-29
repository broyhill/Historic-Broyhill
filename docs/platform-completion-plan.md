# Historic Broyhill: function inventory and completion plan

**Date:** 2026-11-29. **Code read:** `main` at `dff2334`. **Requested by:** Ed Broyhill.

**Goal:** turn the app into one integrated CRM, marketing-automation and AI platform for the venue.

## Direction change: one umbrella (Ed, 2026-11-29)

After this plan was written, Ed decided that his companies should be managed under one umbrella: XSELLNET, with each company as a tenant and Historic Broyhill as the first. His words: "I'm one person with many little companies. Better to manage under one umbrella."

This changes where the work in Part 2 is done. The inventory in Part 1 is unaffected.

| Phase | Where the work is done now |
|---|---|
| 0. Make sending safe | **Here, and first.** The site is live, so the staff alert on new inquiries and the fixes that keep sending safe are needed whichever platform does the marketing later |
| 1. CRM core | **Hold.** The contact list moves to XSELLNET; build here only what staff need in the meantime (seeing all contacts, 1.1) |
| 2. Email marketing | **XSELLNET**, not here |
| 3. Automation | **XSELLNET**, not here |
| 4. Texting and social | **XSELLNET**, not here. The landing-page fix (4.3) stays here while pages are served from this app |
| 5. AI layer | **XSELLNET** for drafting and watchers. Filling in confirmed venue facts (5.1) is still needed and carries over |
| 6. Booking | **Here.** Rooms, availability, date requests and proposals are venue functions XSELLNET does not have |
| 7. Clean-up and operations | **Here**, with one decision made: the Wizard copy in this app is not wired in. XSELLNET holds the original |

What stays in this app for good: the public website, rooms and availability, date requests, events and proposals. This app hands each new inquiry to XSELLNET, and XSELLNET does the marketing.

What has to happen in XSELLNET before Historic Broyhill can move in, from the read-only audit of XSELLNET on 2026-11-29:

1. Host the engine. It runs nowhere today.
2. Join its three parts (engine, operator console, governance spine), which share no code or database.
3. Connect the three send gates that are placeholders today, so that a real send is possible at all.
4. Accept an event venue as a business type. The engine accepts only four types today and would reject one.
5. Give the console a place to manage a contact list.
6. Add an owner's view across all of Ed's companies. The console works one tenant at a time.

### Design: consolidate, but isolate per tenant (Ed, 2026-11-29)

Ed's direction: consolidate, but isolate per tenant, so that data is appended and maintained in one place, the way BroyhillGOP is run on Hetzner. One database and one codebase for the commercial companies, in three layers:

| Layer | What is in it | Who can see it |
|---|---|---|
| Shared reference | Data added once that every company benefits from: appended consumer data, industry codes, templates | Every tenant can read it; none can change it |
| Per-tenant, sealed | Each company's own contacts, messages, approvals and consent records | Only that company. The database itself refuses the rest |
| Owner's view | The cross-company picture: what is waiting, what went out, one person across companies | Ed only |

Why: a new data source is appended once instead of per company; a fix to unsubscribe handling, approvals or the database is made once; there is one backup and one place to audit. Separate copies drift: the Mia cookbook repository is a copy of this app from 2026-10-22 and is 214 commits behind it.

A person who appears in more than one company keeps a separate sealed record in each. The owner's view links them. Companies never see each other's data.

Two conditions:

1. **Commercial companies do not share a database with BroyhillGOP.** Same design, separate database. XSELLNET's own client brief records that campaign-finance-derived names cannot be used commercially, and its documents mark the BroyhillGOP servers as off-limits for its engine.
2. **XSELLNET's isolation has a gap to close first.** Its database enforces tenant isolation on about 35 tables, but the 12 governance tables added in its migration 0015 are not covered.

Not yet decided: the list of companies going under the umbrella and their order.

Until XSELLNET can take a tenant, nothing here is switched off or removed.

This document lists every function in the app with its real state today, then gives the order of work to finish it. It is a plan, not an approval: each phase starts only on Ed's word.

How the states were determined: three read-only code audits plus read-only checks of the live site and staff console on 2026-11-29. Nothing was run against production except page loads and console reads. Which API keys are set in production could not be read (Vercel refused), so "needs a key" means the code needs it, not that it is known to be missing.

## State labels

| Label | Meaning |
|---|---|
| LIVE | Works in production today |
| OFF | Code is complete but switched off, or waiting on a key or connected account |
| PARTIAL | Works in part; the missing piece is named |
| BROKEN | Has a defect that stops it doing its job |
| STUB | A screen or placeholder with no engine behind it |
| REFERENCE | Files in the repo that the app never runs |

## Live numbers (2026-11-29)

| Item | Value |
|---|---|
| Contacts | 2,241, nearly all one "Client List" import from Oct 18 to 23 |
| Emails ever marked sent | 1 (a test reply) |
| Texts, social posts, videos sent | 0 |
| Drafts waiting for staff review | 8 |
| Follow-up journeys | 3, all paused, never run |
| Connected accounts (Meta, TikTok, Shopify, WordPress) | none |
| Brand kit | empty, not confirmed |
| Availability blocks entered by staff | 0 |

---

## Part 1. Function inventory

### 1. Public website

| Function | Where | State | Note |
|---|---|---|---|
| Home, Heritage, Event Spaces, room pages, Packages, Enhancements, Team Building, Gallery, Accommodations, Office Suites, Contact, Spanish page | `app/*/page.tsx` | LIVE | Room sizes, some capacities and hours still `[CONFIRM]` |
| Sitemap, robots, venue schema for search engines | `app/sitemap.ts`, `app/robots.ts`, `lib/site.ts` | LIVE | Points at the `.vercel.app` address; no custom domain |
| Availability calendar | `app/availability`, `lib/venue-db.ts` | PARTIAL | Starts from sample dates and a "sample" label, then lays staff blocks on top. Entering blocks does not remove the sample dates |
| Request a date | `/book`, `app/api/express-book` | LIVE | Does not check the date is actually open |
| Inquiry form | `InquiryForm`, `app/api/capture`, `lib/capture.ts` | LIVE | Saves the lead and stages an AI draft. Emails no one |
| In-person NFC registry | `/capture` | LIVE | Same pipeline as the inquiry form |
| Proposal link for a client | `/proposal/[token]` | LIVE | Read-only page per event |
| Published landing pages | `/p/[id]` | PARTIAL | Serves AI-written HTML on the console's own address; its form captures nothing |
| "Launch" prospect tool and landing-page audit | `/launch`, `/tools` | LIVE | Fetches a visitor-supplied URL without checking redirects |
| Online booking | removed | OFF | Skedda is delayed (Ed, 2026-11-29) |

### 2. CRM

| Function | Where | State | Note |
|---|---|---|---|
| Contact list with search and filters | `app/admin/LeadsPanel`, `api/admin/leads` | PARTIAL | Shows only the first 1,000 of 2,241, silently |
| Contact profile and timeline | `LeadProfile`, `api/admin/leads/profile` | LIVE | Send history reads only the newest 500 items |
| Edit name, edit email, delete contact | same | LIVE | Email is saved as typed, not lowercased; can cause a duplicate later |
| CSV import | `api/admin/leads/import` | LIVE | Up to 20,000 rows; dedupes by email |
| CSV export | `api/admin/leads/export` | PARTIAL | Stops at 5,000 rows; ignores some filters |
| AI lead score and track | `lib/lead-score.ts`, `lib/capture.ts` | LIVE | Falls back to a fixed score of 85 with no AI key |
| Enrichment, find-person, social match | `api/admin/enrich`, `find-person`, `leads/match-social` | OFF | Needs an AI key; find-person needs web search |
| Split names | `api/admin/split-names` | LIVE | |
| Events and proposals | `EventsPanel`, `api/admin/events` | LIVE | Nothing is emailed to the client |
| Date requests inbox | `ExpressPanel`, `api/admin/express-requests` | LIVE | |
| Availability editor | `AvailabilityPanel` | LIVE | Unused so far |
| Tenants as a separate group | none | STUB | Contacts have a status and a track only |
| Tasks, reminders, deal pipeline | none | STUB | Not built |
| Suppression list (unsubscribed, bounced) | none | STUB | Not built in the main app |

### 3. Email

| Function | Where | State | Note |
|---|---|---|---|
| One-to-one send after staff approval | `ReviewPanel`, `api/admin/campaigns` | BROKEN | Sends on Approve while telling staff nothing has gone out; marks "sent" even with no email key |
| Email campaign drafts and test send | `CampaignsPanel`, `api/admin/email-campaigns` | PARTIAL | No send to a list; test send to 5 addresses |
| Email design studio and templates | `StudioPanel`, `TemplatesPanel`, `lib/studio.ts` | LIVE | Unsubscribe link is a literal placeholder |
| Staff alert on a new inquiry | none | STUB | Not built |
| Auto-reply to the visitor | none | STUB | Not built |
| Unsubscribe link and mailing address on every email | none | STUB | Not built; required by CAN-SPAM |
| Bounce and complaint handling | none | STUB | Not built in the main app |
| Open and click tracking | `lib/tripwires.ts`, `api/t/*` | BROKEN | Links in emails have no web address in front of them |

### 4. Automation

| Function | Where | State | Note |
|---|---|---|---|
| Journeys: New inquiry, Tour booked, After an event | `JourneysPanel`, `lib/journeys.ts`, `lib/journey-runner.ts` | OFF | All paused; never run |
| Daily journey runner | `api/cron/journeys` | OFF | Runs once a day; nothing active to run |
| Review mode (staff approve each step) | `lib/journey-runner.ts` | BROKEN | A text step in review mode is sent as an email |
| Automatic mode | same | BROKEN | A failed send adds a duplicate draft every day and can double-send |
| Triggers beyond the three above | none | STUB | Not built |

### 5. Texting

| Function | Where | State | Note |
|---|---|---|---|
| Send a text | `lib/send.ts` (Twilio) | OFF | Only from a journey in automatic mode; needs Twilio keys |
| Opt-in check | `lib/journey-runner.ts` | PARTIAL | Requires the "SMS opt-in" tag, but only reads tags saved as text. Tags saved as a list from the staff contact editor are not recognized, so an opted-in contact edited by staff fails the check |
| STOP replies, carrier registration | none | STUB | Not built |
| Text studio | `PlannedStudioPanel` | STUB | |

### 6. Social, video, media

| Function | Where | State | Note |
|---|---|---|---|
| Social post drafts with AI | `SocialPanel`, `api/admin/social` | PARTIAL | Copy to clipboard only; cannot post |
| Meta (Facebook, Instagram) connection | `api/admin/connect` | OFF | Built; needs Meta app keys |
| TikTok, Shopify, WordPress connections | same | STUB | Return "not implemented" |
| Video maker | `VideoPanel` | PARTIAL | Renders a file in the browser for download; cannot post |
| Photo library, stock search, AI images | `PhotosPanel`, `lib/photos.ts`, `lib/image-gen.ts` | OFF/LIVE | 165 photos on file; stock and AI images need keys |
| Landing page builder (1,342 templates) | `LandingPanel`, `api/admin/landing` | PARTIAL | See published landing pages above |
| Ad, Mailer, Podcast, Call, Proposal, Landing-page, Text studios | `PlannedStudioPanel` | STUB | Seven placeholder screens |
| Direct mail, voicemail drops | none | STUB | Not built |

### 7. AI

| Function | Where | State | Note |
|---|---|---|---|
| Draft writing, scoring, enrichment | `lib/ai.ts` | LIVE | Tries Claude, then Groq, then Gemini; OpenAI only if none is set |
| "Ask" assistant in the console | `AskPanel`, `lib/assistant.ts` | OFF | Needs an AI key. Can already read metrics, search contacts and list the review queue; changes need a Confirm click |
| Email-campaign AI | `api/admin/email-campaigns/[id]/ai` | BROKEN | Works only with a Cursor key, even when Claude is set |
| Marketing Library (what the AI is allowed to say) | `LibraryPanel` | LIVE | 8 entries, all empty watch sources and logs |
| Brand kit | `BrandPanel` | LIVE | Empty |
| Watchers: competitors, reviews, news | `lib/watchers.ts`, `api/cron/watch` | PARTIAL | Daily job runs; reviews need Google keys, competitors need Meta |
| Market benchmarks, ad loop, annual plan, monitoring, tripwire panels | `EcosystemPanel` | STUB | Description text only |

### 8. Access and operations

| Function | Where | State | Note |
|---|---|---|---|
| Staff sign-in | `middleware.ts`, `lib/admin-auth.ts` | PARTIAL | One shared passcode, 12-hour session, no lockout on wrong guesses |
| Per-person logins and a record of who did what | none | STUB | Not built |
| Limits on the public forms | none | STUB | No rate limit or bot check; a known email can be overwritten by anyone |
| Database tables | `prisma/`, `lib/venue-db.ts` | LIVE | Three tables are created on first use, not by the setup SQL |
| Tests and CI | none for the main app | STUB | The 93 tests in `wizard/tests` test the reference copy |
| Setup documents | `README`, `CLAUDE.md`, `AGENTS.md`, `DEPLOY.md`, `.env.example` | BROKEN | Say there is no app; list the wrong database variables; omit the cron key |

### 9. Wizard and reference material

| Function | Where | State | Note |
|---|---|---|---|
| Wizard agency console | `app/admin/wizard-console` | BROKEN | Login and editor call addresses that do not exist here |
| Wizard public capture and unsubscribe pages | `app/wizard/*` | BROKEN | Post to the wrong addresses |
| Wizard engine (campaigns, kill switch, suppressions, compliance) | `lib/wizard`, `app/api/wizard` | OFF | Needs its own database tables, which nothing creates |
| Standalone wizard app | `wizard/` | REFERENCE | Copied from XSELLNET; only its schema is used at build |
| BroyhillGOP ecosystem copies | `platform/ecosystems/` (379 files) | REFERENCE | Never imported |
| Vendor copies | `vendor/` (687 files, 79 MB) | REFERENCE | Never imported |

---

## Part 2. Completion plan

Eight phases, numbered 0 to 7, in order. Each ends with a stated proof. Size is relative: S is a day or two of focused work, M is several days, L is more than a week.

### Phase 0. Make sending safe (do first; nothing else should send before this)

| # | Work | Size |
|---|---|---|
| 0.1 | Suppression list: unsubscribed, bounced and complained addresses are never sent to. Includes the minimum signed feed from the email provider that reports bounces and complaints, so the list can learn about them | M |
| 0.2 | Unsubscribe link and mailing address on every outgoing email | S |
| 0.3 | Fix Approve: one clear step that says exactly what will be sent and to whom, and never marks "sent" when nothing went | S |
| 0.4 | Fix text-sent-as-email in review mode, and keep all texting switched off (review and automatic) until 4.1 is done. All three starter journeys contain a text step | S |
| 0.5 | Fix the duplicate-draft and double-send loop on failed automatic sends | S |
| 0.6 | Fix tracked links so they carry the site address | S |
| 0.7 | Lowercase emails on edit; stop the public form overwriting an existing contact | S |
| 0.8 | Rate limit and bot check on the public forms; stop the open redirect and the lookup that reveals who is a contact | M |
| 0.10 | Launch tool: refuse to follow a website redirect to a private or internal address (`app/api/launch/route.ts` checks only the first address today) | S |
| 0.9 | Email staff when an inquiry or date request arrives | S |

**Proof:** a test contact who unsubscribes receives nothing afterwards; a test bounce reported by the provider lands on the suppression list; a failed send leaves one draft, not several; no text can be sent by any path; a new inquiry reaches a staff inbox.

### Phase 1. CRM core

| # | Work | Size |
|---|---|---|
| 1.1 | Show and page through all contacts; export without the 5,000 cap | S |
| 1.2 | Contact types: prospect, client, tenant, vendor, staff | S |
| 1.3 | Tags and saved segments | M |
| 1.4 | Notes, tasks and reminders on a contact | M |
| 1.5 | Pipeline from inquiry to tour to proposal to booked | M |
| 1.6 | Link events, date requests and proposals to the contact | S |
| 1.7 | Per-person staff logins and an activity record | M |

**Proof:** Sonja can find any of the 2,241 contacts, see everything that happened with them, and see who on staff did it.

### Phase 2. Email marketing

| # | Work | Size |
|---|---|---|
| 2.1 | Send a campaign to a segment, with a preview, a count and a confirmation | M |
| 2.2 | Scheduling and send-rate limits | S |
| 2.3 | Delivery reporting per campaign (the bounce and complaint feed itself is in 0.1) | M |
| 2.4 | Sender authentication for broyhill.net (SPF, DKIM, DMARC) | S, needs DNS access |
| 2.5 | Auto-reply to the visitor on inquiry | S |
| 2.6 | One AI path for email writing (remove the Cursor-only dependency) | S |

**Proof:** a campaign to a 10-person staff segment arrives, tracks opens and clicks, and honors an unsubscribe.

### Phase 3. Automation

| # | Work | Size |
|---|---|---|
| 3.1 | Turn on the three journeys in review mode, email steps only | S |
| 3.1a | Connect the Tour booked and After an event triggers to what staff do in the console. Today only an inquiry enrols a contact automatically; marking an event complete does not | M |
| 3.2 | More triggers: date requested, proposal sent, event anniversary, lease renewal for tenants | M |
| 3.3 | Run the journey job more often than once a day | S |
| 3.4 | Move a journey from review to automatic only after a set number of clean approved sends | S |

**Proof:** a test inquiry, a test tour booking and a test completed event each start the right journey and receive the right follow-ups on schedule, each approved by staff.

### Phase 4. Texting and social

| # | Work | Size |
|---|---|---|
| 4.1 | Carrier registration and STOP handling, then texting from the console. Includes making the opt-in check read tags in both saved forms | M, needs a Twilio account decision |
| 4.2 | Connect Meta; post and schedule to Facebook and Instagram | M, needs Meta app keys |
| 4.3 | Fix landing pages: safe hosting and a working form | M |
| 4.4 | Decide which placeholder studios to build and which to remove | decision |

**Proof:** one approved post appears on the Historic Broyhill Facebook page; one opted-in test number receives a text and can stop it.

### Phase 5. AI layer

| # | Work | Size |
|---|---|---|
| 5.1 | Fill the brand kit and Marketing Library with confirmed venue facts | S, needs Ed's facts |
| 5.2 | Every AI draft grounded in the library, with unknowns flagged | M |
| 5.3 | Finish the review and competitor watchers | S, needs Google and Meta keys |
| 5.4 | Ask assistant: it already has tools to read metrics, search contacts and list the review queue (`lib/assistant.ts`). Confirm it is configured and correct in production, then add what is missing: events, date requests and segments | S to M |

**Proof:** drafts contain no invented venue facts in a sample of 20.

### Phase 6. Booking

| # | Work | Size |
|---|---|---|
| 6.1 | Remove the sample dates and the "sample" label from the calendar's starting data, so staff entries are the only source | S |
| 6.1a | Real availability entered and kept current | S, staff task |
| 6.2 | Date requests checked against availability | S |
| 6.3 | Decide the booking system now that Skedda is delayed | decision |

**Proof:** a date request for a room that staff have marked booked is refused or flagged; the public calendar matches what staff entered.

### Phase 7. Clean-up and operations

| # | Work | Size |
|---|---|---|
| 7.1 | Wizard: wire it in properly or remove its broken pages | decision, then M |
| 7.2 | Reference copies in `platform/` and `vendor/`: keep, or move out of this repo | decision |
| 7.3 | Correct the setup documents and environment list | S |
| 7.4 | Tests and automatic checks for the main app | M |
| 7.5 | Custom domain, error alerts, database backups | S |

**Proof:** the setup documents let a new agent build and run the app without correction; automatic checks run on every change and fail on a broken build; a test error produces an alert; a database backup has been restored once.

---

## Decisions only Ed can make

1. Which email provider sends for the venue, and from which address.
2. Whether texting is wanted at all.
3. Whether to connect Facebook and Instagram.
4. The booking system, now that Skedda is delayed.
5. Wizard: wire it in, or remove it from this app.
6. Whether the BroyhillGOP and vendor reference copies stay in this repo.
7. Which of the seven placeholder studios, direct mail and voicemail are wanted.
8. Who on staff gets a login.

## What is not known

- Which keys are set in production.
- Whether the one email marked sent on Oct 23 actually left.
- The state of the database beyond what the console shows.
- The wizard's internal logic beyond how it is wired.
