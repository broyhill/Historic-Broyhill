import type { Metadata } from "next";
import SiteHeader from "../components/SiteHeader";

/* Heritage — every fact here is already published on this site or on www.broyhill.net.
   Anything not yet confirmed by the owner is marked [CONFIRM: ...] and is not shown as fact. */

export const metadata: Metadata = {
  title: "Heritage — Historic Broyhill",
  description:
    "The story of the Historic Broyhill: built in 1925 as the Old Clemmons School, renovated in 2006, and still gathering the Clemmons community today.",
};

function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`text-[11px] font-semibold uppercase tracking-[0.22em] ${light ? "text-[#d6b574]" : "text-[#a8853f]"}`}>
      {children}
    </p>
  );
}

type Moment = {
  year: string;
  title: string;
  body: string;
  src?: string;
  alt?: string;
  credit?: string;
};

const TIMELINE: Moment[] = [
  {
    year: "1925",
    title: "The Old Clemmons School opens",
    body: "The building goes up as the Old Clemmons School. Its arched doorways, tall windows and checkerboard foyer are still here.",
  },
  {
    year: "1932",
    title: "A choir on the auditorium stage",
    body: "The school auditorium fills for a performance. The same room, stage and all, is today's Magnolia Room.",
    src: "/photos/heritage-then.jpg",
    alt: "The school auditorium long ago, with a choir on the stage beneath draped curtains",
  },
  {
    year: "2005",
    title: "The renovation makes the front page",
    body: "The Winston-Salem Journal covers the old school's new life twice in one year: “A School of Business” on June 7, and “Aegis moving main office to Broyhill Office Suites” on September 9.",
    src: "/photos/press-2005.jpg",
    alt: "Winston-Salem Journal clippings from 2005 about the renovated Old Clemmons School becoming Broyhill Office Suites",
    credit: "Clippings courtesy of the Winston-Salem Journal.",
  },
  {
    year: "2006",
    title: "Renovated for offices and events",
    body: "Ed Broyhill converts the schoolhouse into an office complex with executive suites, meeting rooms and a reception venue, keeping the character of the original architecture.",
  },
  {
    year: "2023",
    title: "The Loft opens",
    body: "A private room for up to 20 is created and launched, with its own bathroom and coffee bar, for meetings that run more than a day.",
    src: "/photos/the-loft.jpg",
    alt: "The Loft set boardroom-style for a meeting",
  },
  {
    year: "Today",
    title: "Still the place Clemmons gathers",
    body: "Weddings, reunions, Chamber meetings, concerts and podcasts share a building that has held the community's memories for a century.",
    src: "/photos/magnolia.jpg",
    alt: "A large group seated at round tables in the Magnolia Room, with a speaker at the front",
  },
];

export default function Heritage() {
  return (
    <main className="hb-body bg-[#f6f1e7] text-[#273440]">
      <SiteHeader />

      <section className="bg-[#182c3e] text-[#e9e2d3]">
        <div className="mx-auto max-w-6xl px-5 py-16 md:py-24">
          <Eyebrow light>Our story</Eyebrow>
          <h1 className="hb-display mt-5 max-w-3xl text-4xl text-[#f4ecda] sm:text-5xl md:text-[3.3rem]">
            Where the walls hold generations of memories.
          </h1>
          <p className="mt-5 max-w-2xl text-[18px] leading-relaxed text-[#bcc6c9]">
            Built in 1925 as the Old Clemmons School and renovated in 2006, the Historic Broyhill is a Triad
            landmark minutes from downtown Winston-Salem. This building houses memories. It houses dreams.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
        <div className="max-w-2xl">
          <Eyebrow>A century in one building</Eyebrow>
          <h2 className="hb-display mt-4 text-3xl text-[#182c3e] md:text-[2.6rem]">From schoolhouse to gathering place.</h2>
        </div>

        <ol className="mt-12 space-y-10 border-l border-[#d9cdb4] pl-6 md:space-y-14 md:pl-10">
          {TIMELINE.map((m) => (
            <li key={m.year} className="relative">
              <span aria-hidden="true" className="absolute -left-[31px] top-2 h-2.5 w-2.5 rounded-full bg-[#c2a15a] md:-left-[46px]" />
              <div className={`grid gap-6 ${m.src ? "md:grid-cols-[1fr_0.9fr] md:items-center" : ""}`}>
                <div>
                  <p className="hb-display text-3xl text-[#a8853f]">{m.year}</p>
                  <h3 className="hb-display mt-1 text-2xl text-[#182c3e]">{m.title}</h3>
                  <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-[#5a6672]">{m.body}</p>
                  {m.credit ? <p className="mt-2 text-xs text-[#8c7d5f]">{m.credit}</p> : null}
                </div>
                {m.src ? (
                  <figure className="overflow-hidden rounded-lg border border-[#e2d8c3] bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.src} alt={m.alt} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  </figure>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-[#e4dac6] bg-[#efe7d6]">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-14 md:grid-cols-[0.82fr_1.18fr] md:items-center md:py-16">
          <div>
            <Eyebrow>The people</Eyebrow>
            <h2 className="hb-display mt-3 text-2xl text-[#182c3e] md:text-3xl">More than desks, offices, and people.</h2>
          </div>
          <p className="text-[16px] leading-relaxed text-[#5a6672]">
            Ed Broyhill converted the old schoolhouse and has invested in the small businesses that work here
            ever since. The tenants down the hall include accountants, attorneys, financial and insurance firms,
            and counseling practices.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="rounded-xl border border-[#e4dac6] bg-[#efe7d6] p-8 text-center">
          <h2 className="hb-display text-2xl text-[#182c3e]">Add your occasion to the story.</h2>
          <p className="mx-auto mt-3 max-w-xl text-[16px] text-[#5a6672]">
            See the rooms where it all happened, then hold a date of your own.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a href="/event-spaces" className="inline-flex min-h-[44px] items-center rounded-md bg-[#c2a15a] px-6 text-sm font-semibold uppercase tracking-[0.1em] text-[#182c3e] transition-colors duration-200 ease-out hover:bg-[#d2b268]">
              Explore the spaces
            </a>
            <a href="/availability" className="inline-flex min-h-[44px] items-center rounded-md border border-[#182c3e]/25 px-6 text-sm font-semibold uppercase tracking-[0.1em] text-[#182c3e] transition-colors duration-200 ease-out hover:border-[#182c3e]/50">
              Check availability
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
