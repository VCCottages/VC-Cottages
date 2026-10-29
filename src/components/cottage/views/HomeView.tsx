"use client";

import { useStore } from "@/lib/store";
import {
  COTTAGE,
  PHOTOS,
  HERO_IMAGE,
  HERO_IMAGE_HOVER,
  HERO_FALLBACK,
  HIGHLIGHTS,
  REVIEWS,
  PRICING,
  formatINR,
  whatsappLink,
} from "@/lib/cottage";
import { Stars } from "../Stars";
import {
  ArrowRight,
  BedDouble,
  Bath,
  Users,
  Mountain,
  Flame,
  ChefHat,
  Trees,
  CalendarCheck,
  MessageCircle,
  Sparkles,
} from "lucide-react";

const HIGHLIGHT_ICONS: Record<string, React.ReactNode> = {
  CliffsideDeck: <Mountain className="h-6 w-6" />,
  Hearth: <Flame className="h-6 w-6" />,
  Chef: <ChefHat className="h-6 w-6" />,
  Trail: <Trees className="h-6 w-6" />,
};

// Hide an <img> layer if the file isn't there yet (photo set 2 pending)
function hideSelf(e: React.SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget;
  if (img.dataset.fbk) return;
  img.dataset.fbk = "1";
  img.style.visibility = "hidden";
}

export default function HomeView() {
  const setView = useStore((s) => s.setView);

  return (
    <div className="anim-fade-up">
      {/* ── Hero — Exterior.jpeg by default, Night Lite Facade.jpeg on hover ── */}
      <section className="group relative grain min-h-[78vh] sm:min-h-[86vh]">
        { }
        {/* base layer: shown until exterior.jpeg arrives */}
        <img
          src={HERO_FALLBACK}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover"
        />
        <img
          src={HERO_IMAGE}
          onError={hideSelf}
          alt="Ooty Royal Mist Retreat — the retreat exterior by day"
          className="absolute inset-0 h-full w-full object-cover text-transparent [font-size:0]"
        />
        <img
          src={HERO_IMAGE_HOVER}
          onError={hideSelf}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover text-transparent [font-size:0] opacity-0 transition-opacity duration-700 group-hover:opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bark/90 via-bark/35 to-bark/30" />
        <div className="relative mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-end px-4 pb-14 pt-24 sm:min-h-[86vh] sm:px-6 sm:pb-20">
          <div className="max-w-2xl text-cream">
            <p className="anim-fade-up mb-3 inline-flex items-center gap-2 rounded-full bg-cream/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-gold" /> Guest favourite · 2026
            </p>
            <h1 className="anim-fade-up-1 font-display text-4xl font-semibold leading-[1.05] sm:text-6xl">
              Ooty Royal Mist Retreat
            </h1>
            <p className="anim-fade-up-2 mt-3 font-display text-lg italic text-cream/90 sm:text-2xl">
              {COTTAGE.tagline}
            </p>
            <p className="anim-fade-up-2 mt-4 max-w-xl text-sm leading-relaxed text-cream/80 sm:text-base">
              A homely hillside retreat above Coonoor — mountain views out of every
              window, a bonfire corner for chilly Nilgiris evenings, and breakfast
              that tastes like home.
            </p>
            <div className="anim-fade-up-3 mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={() => setView("booking")}
                className="group inline-flex items-center gap-2 rounded-full bg-ember px-7 py-3.5 text-base font-semibold text-primary-foreground shadow-lg shadow-black/25 transition hover:bg-ember-dark active:scale-[0.98]"
              >
                Check availability
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => setView("cottage")}
                className="rounded-full border border-cream/40 px-7 py-3.5 text-base font-semibold text-cream backdrop-blur-sm transition hover:bg-cream/15"
              >
                Explore the cottage
              </button>
            </div>
            <div className="anim-fade-up-3 mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-cream/85">
              <span className="inline-flex items-center gap-1.5">
                <Stars rating={5} /> {COTTAGE.rating} · {COTTAGE.reviewCount} reviews
              </span>
              <span>Rooms from {formatINR(PRICING.roomNight)}/night</span>
              <span className="hidden sm:inline">·</span>
              <span>Entire villa {formatINR(PRICING.villaNight)} · sleeps {COTTAGE.maxGuests}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Quick stats bar ── */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-border px-4 sm:grid-cols-4 sm:px-6">
          {[
            { icon: <BedDouble className="h-5 w-5 text-ember" />, top: `${COTTAGE.bedrooms} comfortable rooms`, sub: `${COTTAGE.baths} attached bathrooms · hot water 24×7` },
            { icon: <Users className="h-5 w-5 text-ember" />, top: `Sleeps ${COTTAGE.maxGuests}`, sub: "or a private bedroom for 2 adults + 1 child" },
            { icon: <Mountain className="h-5 w-5 text-ember" />, top: "Mountain views", sub: "1,850 m in the Nilgiris" },
            { icon: <Flame className="h-5 w-5 text-ember" />, top: "Bonfire + mountain views", sub: "firewood, chairs & starlit skies" },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-5 sm:px-5">
              <div className="hidden sm:block">{s.icon}</div>
              <div>
                <p className="text-sm font-semibold text-bark">{s.top}</p>
                <p className="text-xs text-muted-foreground">{s.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Intro split ── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember">The retreat</p>
            <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-bark sm:text-4xl">
              Three days here slow time right down
            </h2>
            <p className="mt-5 leading-relaxed text-cocoa">{COTTAGE.description}</p>
            <p className="mt-4 leading-relaxed text-cocoa">
              Weekends are what we keep this place for. Arrive by afternoon to tea and hot
              pakoras on the balcony as the mist fills the valley, spend Saturday on the tea
              trail or watching the toy train cross the viaduct, and leave Sunday with a jar
              of homemade chocolate and forest-honey from our neighbours. Everything —
              firewood, linens, breakfast — is thought through before you arrive.
            </p>
            <div className="mt-7 grid grid-cols-2 gap-3 sm:max-w-md">
              {[
                { icon: <Bath className="h-4 w-4 text-ember" />, t: `Check-in ${COTTAGE.checkInWindow} · out ${COTTAGE.checkOutTime}` },
                { icon: <CalendarCheck className="h-4 w-4 text-ember" />, t: "Instant booking confirmation" },
                { icon: <ChefHat className="h-4 w-4 text-ember" />, t: "Home-style Nilgiris breakfast" },
                { icon: <MessageCircle className="h-4 w-4 text-ember" />, t: `Reception replies ${COTTAGE.responseTime}` },
              ].map((i, idx) => (
                <p key={idx} className="flex items-center gap-2 text-sm font-medium text-bark">
                  {i.icon} {i.t}
                </p>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            { }
            <img
              src={PHOTOS[2].url}
              alt={PHOTOS[2].caption}
              className="h-48 w-full rounded-xl object-cover shadow-md sm:h-64"
            />
            <img
              src={PHOTOS[4].url}
              alt={PHOTOS[4].caption}
              className="mt-8 h-48 w-full rounded-xl object-cover shadow-md sm:h-64"
            />
            <img
              src={PHOTOS[9].url}
              alt={PHOTOS[9].caption}
              className="-mt-4 h-44 w-full rounded-xl object-cover shadow-md sm:h-56"
            />
            <img
              src={PHOTOS[1].url}
              alt={PHOTOS[1].caption}
              className="mt-4 h-44 w-full rounded-xl object-cover shadow-md sm:h-56"
            />
            { }
          </div>
        </div>
      </section>

      {/* ── Highlights ── */}
      <section className="bg-sand/60 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember">Why guests book direct</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-bark sm:text-4xl">
              Made for slow mountain weekends
            </h2>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map((h) => (
              <div
                key={h.title}
                className="group rounded-2xl border border-border bg-card p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-ember-soft text-ember transition group-hover:bg-ember group-hover:text-primary-foreground">
                  {HIGHLIGHT_ICONS[h.icon]}
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-bark">{h.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-cocoa">{h.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Gallery strip ── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember">Gallery</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-bark sm:text-4xl">
              Wander through the Retreat
            </h2>
          </div>
          <button
            onClick={() => setView("gallery")}
            className="group hidden shrink-0 items-center gap-1.5 rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-bark transition hover:bg-sand sm:inline-flex"
          >
            View all {PHOTOS.length} photos
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </button>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {PHOTOS.slice(0, 7).map((p, i) => (
            <button
              key={p.url}
              onClick={() => setView("gallery")}
              className={`group relative overflow-hidden rounded-xl shadow-sm ${i === 0 ? "col-span-2 row-span-2" : ""}`}
              aria-label={`Open photo: ${p.caption}`}
            >
              { }
              <img
                src={p.url}
                alt={p.caption}
                className={`w-full object-cover transition duration-500 group-hover:scale-105 ${i === 0 ? "h-64 sm:h-[26rem]" : "h-28 sm:h-[7.8rem]"}`}
              />
              <span className="absolute inset-0 bg-gradient-to-t from-bark/50 to-transparent opacity-0 transition group-hover:opacity-100" />
            </button>
          ))}
        </div>
        <button
          onClick={() => setView("gallery")}
          className="mt-5 w-full rounded-full border border-border py-3 text-sm font-semibold text-bark transition hover:bg-sand sm:hidden"
        >
          View all {PHOTOS.length} photos
        </button>
      </section>

      {/* ── Reviews preview ── */}
      <section className="bg-bark py-16 text-cream sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-soft">Guest stories</p>
              <h2 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
                {COTTAGE.rating} out of 5 — from {COTTAGE.reviewCount} stays
              </h2>
            </div>
            <button
              onClick={() => setView("cottage")}
              className="rounded-full border border-cream/30 px-5 py-2.5 text-sm font-semibold transition hover:bg-cream/10"
            >
              Read all reviews
            </button>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {REVIEWS.slice(0, 3).map((r) => (
              <figure
                key={r.name}
                className="flex h-full flex-col rounded-2xl bg-cream/[0.07] p-6 backdrop-blur-sm ring-1 ring-cream/10"
              >
                <Stars rating={r.rating} />
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-cream/85">
                  “{r.text}”
                </blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-cream"
                    style={{ backgroundColor: `hsl(${r.avatarHue} 45% 42%)` }}
                  >
                    {r.name.charAt(0)}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{r.name}</span>
                    <span className="block text-xs text-cream/60">
                      {r.city} · {r.date}
                    </span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA banner ── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="relative overflow-hidden rounded-3xl bg-ember px-6 py-14 text-center text-primary-foreground shadow-xl sm:px-12">
          <div className="pointer-events-none absolute -left-10 -top-10 h-48 w-48 rounded-full bg-cream/10" />
          <div className="pointer-events-none absolute -bottom-16 -right-10 h-64 w-64 rounded-full bg-bark/15" />
          <h2 className="relative font-display text-3xl font-semibold sm:text-4xl">
            Your weekend in the mountains starts here
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/90 sm:text-base">
            Direct bookings get our best rate — no platform fees, free cancellation
            up to 24 hours before check-in, and a warm Nilgiris welcome on arrival.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => setView("booking")}
              className="rounded-full bg-cream px-8 py-3.5 text-base font-semibold text-ember shadow-lg transition hover:bg-white active:scale-[0.98]"
            >
              Book your stay — from {formatINR(PRICING.roomNight)}/night
            </button>
            <a
              href={whatsappLink("Hi Ooty Royal Mist Retreat! I'd like to plan a weekend stay. Can you help?")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-cream/50 px-8 py-3.5 text-base font-semibold text-cream transition hover:bg-cream/10"
            >
              <MessageCircle className="h-5 w-5" /> Chat with Reception
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
