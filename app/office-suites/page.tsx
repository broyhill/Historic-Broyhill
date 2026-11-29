import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";
import { VENUE } from "@/lib/site";

/* Office Suites — facts from the issue #6 fact sheet and www.broyhill.net only.
   Suite sizes, rents and current availability are not published: [CONFIRM: suite availability]. */

export const metadata: Metadata = {
  title: "Office Suites & Virtual Office — Historic Broyhill",
  description:
    "Executive office suites, the Virtual Office Program at $150 a month, meeting rooms by the day and the HB Podcast Studio, in a 1925 landmark in Clemmons, NC.",
};

function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`text-[11px] font-semibold uppercase tracking-[0.22em] ${light ? "text-[#d6b574]" : "text-[#7a5f24]"}`}>
      {children}
    </p>
  );
}

const PHOTOS = [
  { src: "/photos/office-suite.jpg", alt: "An executive office with a leather sofa, an oriental rug and wood-paneled shelving", label: "Executive office suite", pos: "50% 55%" },
  { src: "/photos/office-lobby.jpg", alt: "The lobby and reception desk with hardwood floors and tall windows", label: "Lobby & reception", pos: "50% 50%" },
  { src: "/photos/office-desk.jpg", alt: "A private office with a wooden desk, bookshelves and framed certificates", label: "Private office", pos: "50% 50%" },
  { src: "/photos/office-lounge.jpg", alt: "A lounge area with a patterned sofa and a long hallway beyond", label: "Lounge area", pos: "50% 50%" },
];

const VIRTUAL_OFFICE = [
  "Professional business address",
  "Wi-Fi, coffee and tea",
  "Lobby for receiving your guests",
  "Copier and scanner account: 50 color and 100 black-and-white pages free each month",
  "2 hours in the large conference room",
  "Two 6-seat breakout rooms, subject to availability",
  "One key fob (extra fobs $50)",
];

export default function OfficeSuites() {
  return (
    <main className="hb-body bg-[#f6f1e7] text-[#273440]">
      <SiteHeader />

      <section className="bg-[#182c3e] text-[#e9e2d3]">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
          <Eyebrow light>Work here</Eyebrow>
          <h1 className="hb-display mt-5 max-w-3xl text-4xl text-[#f4ecda] sm:text-5xl md:text-[3.3rem]">
            Class A offices with character.
          </h1>
          <p className="mt-5 max-w-2xl text-[18px] leading-relaxed text-[#bcc6c9]">
            Executive suites, key-man offices and small conference rooms in a 1925 schoolhouse, minutes from
            downtown Winston-Salem.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#tour" className="inline-flex min-h-[44px] items-center rounded-md bg-[#c2a15a] px-6 text-sm font-semibold uppercase tracking-[0.1em] text-[#182c3e] transition-colors duration-200 ease-out hover:bg-[#d2b268]">
              Request a tour
            </a>
            <a href={`mailto:${VENUE.suitesEmail}`} className="inline-flex min-h-[44px] items-center rounded-md border border-white/25 px-6 text-sm font-semibold uppercase tracking-[0.1em] text-[#e9e2d3] transition-colors duration-200 ease-out hover:border-white/55">
              Email {VENUE.suitesEmail}
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {PHOTOS.map((p) => (
            <figure key={p.src} className="overflow-hidden rounded-lg border border-[#e2d8c3] bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={p.alt} loading="lazy" className="aspect-[4/3] w-full object-cover" style={{ objectPosition: p.pos }} />
              <figcaption className="px-3 py-2 text-[13px] text-[#5a6672]">{p.label}</figcaption>
            </figure>
          ))}
        </div>

        <div className="mt-14 grid gap-10 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Eyebrow>Executive office suites</Eyebrow>
            <h2 className="hb-display mt-4 text-3xl text-[#182c3e] md:text-[2.6rem]">An address people remember.</h2>
            <p className="mt-4 text-[17px] leading-relaxed text-[#5a6672]">
              Move-in-ready offices in a landmark setting. Your neighbors are accountants, attorneys, financial
              and insurance firms, and counseling practices, and the lobby, lounge and courtyard are shared
              by everyone in the building.
            </p>
            <p className="mt-4 text-[17px] leading-relaxed text-[#5a6672]">
              Suites open up from time to time. Tell us how many people and offices you need and when you
              would like to move in, and Sonja will tell you what is available.
            </p>
            <a href={`mailto:${VENUE.suitesEmail}`} className="mt-6 inline-flex min-h-[44px] items-center text-sm font-semibold text-[#182c3e] underline decoration-[#c2a15a] underline-offset-4 transition-colors duration-200 ease-out hover:text-[#7a5f24]">
              Ask about availability →
            </a>
          </div>

          <div className="rounded-xl border border-[#e2d8c3] bg-white/60 p-7">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="hb-display text-2xl text-[#182c3e]">Virtual Office Program</h2>
              <span className="hb-display whitespace-nowrap text-2xl text-[#a8853f]">
                $150<span className="text-sm text-[#6f6247]">/mo</span>
              </span>
            </div>
            <p className="mt-1 text-xs uppercase tracking-wider text-[#6f6247]">12-month term</p>
            <p className="mt-4 text-[15px] leading-relaxed text-[#5a6672]">
              A business address and a place to meet clients, without leasing a full suite.
            </p>
            <ul className="mt-4 space-y-2 text-[15px] text-[#5a6672]">
              {VIRTUAL_OFFICE.map((item) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden="true" className="text-[#a8853f]">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-y border-[#e4dac6] bg-[#efe7d6]">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-14 md:grid-cols-2 md:py-16">
          <div className="rounded-xl border border-[#e2d8c3] bg-white/60 p-7">
            <h2 className="hb-display text-2xl text-[#182c3e]">The Boardrooms</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#5a6672]">
              Meeting rooms by the day or half day, with boardroom tables, upholstered chairs, whiteboards and
              Wi-Fi. Open to tenants and to the public.
            </p>
            <a href="/event-spaces/the-boardrooms" className="mt-4 inline-flex min-h-[44px] items-center text-sm font-semibold text-[#182c3e] transition-colors duration-200 ease-out hover:text-[#7a5f24]">
              See The Boardrooms →
            </a>
          </div>
          <div className="rounded-xl border border-[#e2d8c3] bg-white/60 p-7">
            <h2 className="hb-display text-2xl text-[#182c3e]">The HB Podcast Studio</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#5a6672]">
              Top-quality equipment that is user-friendly and turnkey, with an engineer on hand. Record a
              podcast, an interview or a promotion without the setup.
            </p>
            <a href="/contact#write" className="mt-4 inline-flex min-h-[44px] items-center text-sm font-semibold text-[#182c3e] transition-colors duration-200 ease-out hover:text-[#7a5f24]">
              Ask about studio time →
            </a>
          </div>
        </div>
      </section>

      <section id="tour" className="bg-[#182c3e] text-[#e9e2d3]">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-2 md:py-24">
          <div>
            <Eyebrow light>Request a tour</Eyebrow>
            <h2 className="hb-display mt-4 text-3xl leading-tight text-[#f4ecda] md:text-[2.6rem]">Come see the building.</h2>
            <p className="mt-4 max-w-md text-[17px] leading-relaxed text-[#bcc6c9]">
              Tell us how many people and offices you need, and we will set a time to walk the suites.
            </p>
            <div className="mt-6 space-y-2 text-[15px] text-[#bcc6c9]">
              <p>{VENUE.street} · {VENUE.city}, {VENUE.state} {VENUE.zip}</p>
            </div>
          </div>
          <div className="self-start rounded-xl bg-[#f6f1e7] p-6 text-[#273440] sm:p-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#7a5f24]">Event Director</p>
            <p className="hb-display mt-2 text-2xl text-[#182c3e]">Sonja Kennedy</p>
            <p className="mt-3 text-[16px] leading-relaxed text-[#5a6672]">
              Call or email Sonja to arrange a tour or ask what is available.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href="tel:+13369088382" className="inline-flex min-h-[44px] items-center rounded-md bg-[#182c3e] px-6 text-sm font-semibold uppercase tracking-[0.1em] text-[#f4ecda] transition-colors duration-200 ease-out hover:bg-[#243b50]">
                Call 336-908-8382
              </a>
              <a href={`mailto:${VENUE.suitesEmail}`} className="inline-flex min-h-[44px] items-center rounded-md border border-[#182c3e]/25 px-6 text-sm font-semibold uppercase tracking-[0.1em] text-[#182c3e] transition-colors duration-200 ease-out hover:border-[#182c3e]/50">
                Send an email
              </a>
            </div>
            <dl className="mt-6 space-y-1 border-t border-[#e2d8c3] pt-5 text-[15px] text-[#5a6672]">
              <div className="flex flex-wrap items-center gap-x-2">
                <dt className="font-semibold text-[#182c3e]">Direct</dt>
                <dd><a href="tel:+13369088382" className="inline-flex min-h-[44px] items-center underline decoration-[#c2a15a] underline-offset-4 hover:text-[#182c3e]">336-908-8382</a></dd>
              </div>
              <div className="flex flex-wrap items-center gap-x-2">
                <dt className="font-semibold text-[#182c3e]">Office</dt>
                <dd><a href={VENUE.phoneHref} className="inline-flex min-h-[44px] items-center underline decoration-[#c2a15a] underline-offset-4 hover:text-[#182c3e]">{VENUE.phone}</a></dd>
              </div>
              <div className="flex flex-wrap items-center gap-x-2">
                <dt className="font-semibold text-[#182c3e]">Email</dt>
                <dd><a href={`mailto:${VENUE.suitesEmail}`} className="inline-flex min-h-[44px] items-center break-all underline decoration-[#c2a15a] underline-offset-4 hover:text-[#182c3e]">{VENUE.suitesEmail}</a></dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </main>
  );
}
