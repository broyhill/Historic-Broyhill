import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";
import InquiryForm from "../components/InquiryForm";
import { VENUE } from "@/lib/site";

/* Contact & Directions — issue #6 fact sheet details only.
   Opening hours are not published: [CONFIRM: hours]. No hours are shown until the owner supplies them. */

export const metadata: Metadata = {
  title: "Contact & Directions — Historic Broyhill",
  description:
    "Call, email or visit the Historic Broyhill at 3540 Clemmons Road, Suite 111, Clemmons, NC 27012. Phone 336-793-1191.",
};

function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`text-[11px] font-semibold uppercase tracking-[0.22em] ${light ? "text-[#d6b574]" : "text-[#7a5f24]"}`}>
      {children}
    </p>
  );
}

const ADDRESS_LINE = `${VENUE.street}, ${VENUE.city}, ${VENUE.state} ${VENUE.zip}`;
const MAPS_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ADDRESS_LINE)}`;

const linkOnLight =
  "inline-flex min-h-[44px] items-center break-all font-semibold text-[#182c3e] underline decoration-[#c2a15a] underline-offset-4 transition-colors duration-200 ease-out hover:text-[#7a5f24]";

export default function Contact() {
  return (
    <main className="hb-body bg-[#f6f1e7] text-[#273440]">
      <SiteHeader />

      <section className="bg-[#182c3e] text-[#e9e2d3]">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
          <Eyebrow light>Contact &amp; directions</Eyebrow>
          <h1 className="hb-display mt-5 max-w-3xl text-4xl text-[#f4ecda] sm:text-5xl md:text-[3.3rem]">
            Come by, call, or write.
          </h1>
          <p className="mt-5 max-w-2xl text-[18px] leading-relaxed text-[#bcc6c9]">
            The Historic Broyhill is on Clemmons Road in Clemmons, North Carolina, minutes from downtown
            Winston-Salem.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-[#e2d8c3] bg-white/60 p-7">
            <Eyebrow>Events &amp; general</Eyebrow>
            <p className="mt-4">
              <a href={VENUE.phoneHref} className={`hb-display text-2xl ${linkOnLight}`}>{VENUE.phone}</a>
            </p>
            <p>
              <a href={`mailto:${VENUE.email}`} className={`text-[16px] ${linkOnLight}`}>{VENUE.email}</a>
            </p>
          </div>

          <div className="rounded-xl border border-[#e2d8c3] bg-white/60 p-7">
            <Eyebrow>Office suites</Eyebrow>
            <p className="mt-4 text-[15px] leading-relaxed text-[#5a6672]">
              Sonja Kennedy, Event Director, handles suite inquiries and the Virtual Office Program.
            </p>
            <p>
              <a href="tel:+13369088382" className={`text-[16px] ${linkOnLight}`}>336-908-8382</a>
            </p>
            <p>
              <a href={`mailto:${VENUE.suitesEmail}`} className={`text-[16px] ${linkOnLight}`}>{VENUE.suitesEmail}</a>
            </p>
            <p>
              <a href="/office-suites" className={`text-sm ${linkOnLight}`}>About the suites →</a>
            </p>
          </div>

          <div className="rounded-xl border border-[#e2d8c3] bg-white/60 p-7">
            <Eyebrow>Book a room</Eyebrow>
            <p className="mt-4 text-[15px] leading-relaxed text-[#5a6672]">
              Ask for a room on a date, or check open dates first.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a href="/book" className="inline-flex min-h-[44px] items-center rounded-md bg-[#c2a15a] px-5 text-sm font-semibold uppercase tracking-[0.1em] text-[#182c3e] transition-colors duration-200 ease-out hover:bg-[#d2b268]">
                Book now
              </a>
              <a href="/availability" className="inline-flex min-h-[44px] items-center rounded-md border border-[#182c3e]/25 px-5 text-sm font-semibold uppercase tracking-[0.1em] text-[#182c3e] transition-colors duration-200 ease-out hover:border-[#182c3e]/50">
                Availability
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#e4dac6] bg-[#efe7d6]">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-2 md:items-center md:py-16">
          <div>
            <Eyebrow>Find us</Eyebrow>
            <h2 className="hb-display mt-4 text-3xl text-[#182c3e] md:text-[2.6rem]">Directions</h2>
            <address className="mt-5 text-[18px] not-italic leading-relaxed text-[#273440]">
              {VENUE.name}
              <br />
              {VENUE.street}
              <br />
              {VENUE.city}, {VENUE.state} {VENUE.zip}
            </address>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-[#5a6672]">
              Parking is on site. Look for the white columns on Clemmons Road.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center rounded-md bg-[#182c3e] px-6 text-sm font-semibold uppercase tracking-[0.1em] text-[#f4ecda] transition-colors duration-200 ease-out hover:bg-[#243b50]">
                Get directions
              </a>
            </div>
            <p className="mt-6 text-[15px] text-[#5a6672]">
              Follow along:{" "}
              <a href={VENUE.instagram} target="_blank" rel="noopener noreferrer" className={linkOnLight}>Instagram</a>
              {" · "}
              <a href={VENUE.facebook} target="_blank" rel="noopener noreferrer" className={linkOnLight}>Facebook</a>
            </p>
          </div>
          <figure className="overflow-hidden rounded-lg border border-[#e2d8c3] bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/photos/exterior-day.jpg"
              alt="The brick front of the Historic Broyhill in daylight, with white columns, a wide lawn and the Broyhill Office Suites awning"
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
          </figure>
        </div>
      </section>

      <section id="write" className="bg-[#182c3e] text-[#e9e2d3]">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-2 md:py-24">
          <div>
            <Eyebrow light>Send a note</Eyebrow>
            <h2 className="hb-display mt-4 text-3xl leading-tight text-[#f4ecda] md:text-[2.6rem]">Tell us what you have in mind.</h2>
            <p className="mt-4 max-w-md text-[17px] leading-relaxed text-[#bcc6c9]">
              An event, a recording session or a visit. We will reply by email or phone.
            </p>
          </div>
          <div className="rounded-xl bg-[#f6f1e7] p-6 text-[#273440] sm:p-8">
            <InquiryForm initialInterest="Something else" ctaLabel="Send" />
          </div>
        </div>
      </section>
    </main>
  );
}
