"use client";

import { useStore } from "@/lib/store";
import {
  COTTAGE,
  PHOTOS,
  HERO_IMAGE,
  HERO_IMAGE_HOVER,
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

// Hide an <img> layer gracefully if the file ever fails to load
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
        <img
          src={HERO_IMAGE}
          onError={hideSelf}
          alt="VC Cottages — the villa exterior by day"
          className="absolute inset-0 h-full w-full object-cover text-transparent [font-size:0]"
        />
        <img
          src={HERO_IMAGE_HOVER}
          onError={hideSelf}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover text-transparent [font-size:0] opacity-0 transition-opacity duration-700 group-hover:opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#142a1d]/90 via-[#142a1d]/35 to-[#142a1d]/30" />
        <div className="relative mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-end px-4 pb-14 pt-24 sm:min-h-[86vh] sm:px-6 sm:pb-20">
          <div className="w-full max-w-2xl text-[#faf7ec]">
            <p className="anim-fade-up mb-3 inline-flex items-center gap-2 rounded-full bg-[#faf7ec]/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-gold" /> Guest favourite · rated {COTTAGE.rating}/5
            </p>
            <h1 className="anim-fade-up-1 font-display text-4xl font-semibold leading-[1.05] sm:text-6xl">
              VC Cottages
            </h1>
            <p className="anim-fade-up-2 mt-3 font-display text-lg italic text-[#faf7ec]/90 sm:text-2xl break-words">
              {COTTAGE.tagline}
            </p>
            <p className="anim-fade-up-2 mt-4 max-w-xl text-sm leading-relaxed text-[#faf7ec]/80 sm:text-base">
              A homely hillside retreat above Coonoor — mountain views out of every
              window, a bonfire corner for chilly Nilgiris evenings, and breakfast
              that tastes like home.
            </p>
            <div className="anim-fade-up-3 mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                onClick={() => setView("booking")}
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-ember px-7 py-3.5 text-base font-semibold text-primary-foreground shadow-lg shadow-black/25 transition hover:bg-ember-dark active:scale-[0.98]"
              >
                Check availability
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => setView("cottage")}
                className="rounded-full border border-[#faf7ec]/40 px-7 py-3.5 text-base font-semibold text-[#faf7ec] text-center backdrop-blur-sm transition hover:bg-[#faf7ec]/15"
              >
                Explore the cottage
              </button>
            </div>
            <div className="anim-fade-up-3 mt-7 flex flex-wrap items-center gap-2 sm:gap-x-4 sm:gap-y-2 text-xs sm:text-sm text-[#faf7ec]/90">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#faf7ec]/12 px-3 py-1 backdrop-blur-sm">
                <Stars rating={5} className="[&_svg]:h-3.5 [&_svg]:w-3.5" />
                <span className="font-semibold">{COTTAGE.rating}</span> · {COTTAGE.reviewCount} reviews
              </span>
              <span className="inline-flex items-center rounded-full bg-[#faf7ec]/15 px-3 py-1 font-semibold text-gold backdrop-blur-sm whitespace-nowrap">
                Rooms from {formatINR(PRICING.roomNightFrom)}/night
              </span>
              <span className="inline-flex items-center rounded-full bg-[#faf7ec]/12 px-3 py-1 backdrop-blur-sm whitespace-nowrap">
                Entire villa {formatINR(PRICING.villaNight)} · sleeps {COTTAGE.maxGuests}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Quick stats bar ── */}
      <section className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-2 px-4 sm:grid-cols-4 sm:divide-x sm:divide-border sm:px-6">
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
            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:max-w-md">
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
              src={PHOTOS[10].url}
              alt={PHOTOS[10].caption}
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
              <span className="absolute inset-0 bg-gradient-to-t from-[#142a1d]/50 to-transparent opacity-0 transition group-hover:opacity-100" />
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

      {/* ── Reviews preview: Cozy Nilgiris Evening Atmosphere ── */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#111913] via-[#16251a] to-[#0e1610] dark:from-[#140e05] dark:via-[#1e1509] dark:to-[#0f0b04] py-16 sm:py-24 text-[#faf7ec] border-y border-gold/25">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-gold/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#fae19c]">Guest stories</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 backdrop-blur-md">
                  <Sparkles className="h-3 w-3 text-gold" /> Google Verified
                </span>
              </div>
              <h2 className="mt-2 font-display text-3xl font-semibold text-white sm:text-4xl">
                {COTTAGE.rating} out of 5 — from {COTTAGE.reviewCount} happy stays
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => setView("reviews")}
                className="rounded-full bg-gradient-to-r from-[#d4af37] via-[#f3c959] to-[#c88a1b] px-6 py-2.5 text-sm font-bold text-[#140e04] shadow-md hover:brightness-105 active:scale-95 transition-all"
              >
                Write a Review
              </button>
              <button
                onClick={() => setView("reviews")}
                className="rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition-all"
              >
                Read all reviews
              </button>
            </div>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {REVIEWS.slice(0, 3).map((r) => (
              <figure
                key={r.name}
                className="flex h-full flex-col justify-between rounded-2xl bg-white/[0.06] border border-white/12 p-6 backdrop-blur-md text-white hover:border-gold/40 transition-colors shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Stars rating={r.rating} />
                    <span className="text-[11px] font-semibold text-[#fae19c]">Google Review</span>
                  </div>
                  <blockquote className="mt-3.5 text-sm leading-relaxed text-white/90 italic">
                    “{r.text}”
                  </blockquote>
                </div>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-white/10 pt-4">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-xs"
                    style={{ backgroundColor: `hsl(${r.avatarHue} 55% 38%)` }}
                  >
                    {r.name.charAt(0)}
                  </span>
                  <div>
                    <span className="block text-sm font-semibold text-white">{r.name}</span>
                    <span className="block text-xs text-white/65">
                      {r.city} · {r.date}
                    </span>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA banner ── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="relative overflow-hidden rounded-3xl bg-ember px-4 py-12 text-center text-primary-foreground shadow-xl sm:px-12 sm:py-14">
          <div className="pointer-events-none absolute -left-10 -top-10 h-48 w-48 rounded-full bg-cream/10" />
          <div className="pointer-events-none absolute -bottom-16 -right-10 h-64 w-64 rounded-full bg-bark/15" />
          <h2 className="relative font-display text-3xl font-semibold sm:text-4xl">
            Your weekend in the mountains starts here
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/90 sm:text-base">
            Direct bookings get our best rate — no platform fees, free cancellation
            up to 24 hours before check-in, and a warm Nilgiris welcome on arrival.
          </p>
          <div className="relative mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              onClick={() => setView("booking")}
              className="rounded-full bg-cream px-4 py-3 text-xs sm:text-base font-semibold text-ember shadow-lg transition hover:bg-white active:scale-[0.98] sm:px-8 sm:py-3.5"
            >
              Book your stay — from {formatINR(PRICING.roomNightFrom)}/night
            </button>
            <a
              href={whatsappLink("Hi VC Cottages! I'd like to plan a weekend stay. Can you help?")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-cream/50 px-4 py-3 text-xs sm:text-base font-semibold text-cream transition hover:bg-cream/10 sm:px-8 sm:py-3.5"
            >
              <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5" /> Chat with Reception
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
