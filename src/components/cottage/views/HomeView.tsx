"use client";

import { useEffect } from "react";
import { useStore, type PropertyId } from "@/lib/store";
import {
  COTTAGE,
  PROPERTIES,
  getProperty,
  PHOTOS,
  HERO_IMAGE,
  HERO_IMAGE_HOVER,
  HIGHLIGHTS,
  PRICING,
  formatINR,
  whatsappLink,
} from "@/lib/cottage";
import {
  getDynamicVillaRate,
  getDynamicRoomStartingRate,
  getDynamicVillaIncludedGuests,
  getDynamicVillaMaxGuests,
  getDynamicExtraGuestFee,
} from "@/lib/pricingEngine";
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
  MapPin,
  Wifi,
  Building2,
  Check,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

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
  const {
    setView,
    selectedPropertyId,
    setSelectedProperty,
    pricingConfig,
    fetchPricing,
    reviews,
    reviewStats,
    fetchReviews,
  } = useStore();
  const current = getProperty(selectedPropertyId);

  useEffect(() => {
    fetchPricing();
    fetchReviews();
  }, [fetchPricing, fetchReviews]);

  const startingRateAll = Math.min(
    getDynamicRoomStartingRate("ooty-royal-misty", pricingConfig),
    getDynamicRoomStartingRate("vc-royal-blossom", pricingConfig)
  );

  return (
    <div className="anim-fade-up w-full max-w-full min-w-0 overflow-x-hidden">
      {/* ── Hero — Exterior.jpeg by default, exterior-2.jpeg on hover ── */}
      <section className="group relative grain min-h-[78vh] sm:min-h-[86vh] w-full max-w-full overflow-hidden">
        <img
          src={current.heroImage}
          onError={hideSelf}
          alt={`${current.name} — exterior by day`}
          className="absolute inset-0 h-full w-full object-cover text-transparent [font-size:0]"
        />
        <img
          src={current.heroImageHover}
          onError={hideSelf}
          alt={`${current.name} — evening exterior view`}
          className="absolute inset-0 h-full w-full object-cover text-transparent [font-size:0] opacity-0 transition-opacity duration-700 group-hover:opacity-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#142a1d]/90 via-[#142a1d]/35 to-[#142a1d]/30" />
        <div className="relative mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-end px-4 pb-14 pt-24 sm:min-h-[86vh] sm:px-6 sm:pb-20">
          <div className="w-full max-w-2xl text-[#faf7ec]">
            <p className="anim-fade-up mb-3 inline-flex items-center gap-2 rounded-full bg-[#faf7ec]/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-gold" /> VC Cottages · 2 Hilltop Properties in Coonoor
            </p>
            <h1 className="anim-fade-up-1 font-display text-3xl font-semibold leading-tight sm:text-6xl">
              VC Cottages
            </h1>
            <p className="anim-fade-up-2 mt-3 font-display text-base italic text-[#faf7ec]/90 sm:text-2xl break-words">
              {current.tagline}
            </p>
            <p className="anim-fade-up-2 mt-3 sm:mt-4 max-w-xl text-xs sm:text-base leading-relaxed text-[#faf7ec]/80">
              Homely hillside retreats above Coonoor — mountain views out of every
              window, a bonfire corner for chilly Nilgiris evenings, and breakfast
              that tastes like home.
            </p>
            <div className="anim-fade-up-3 mt-6 sm:mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                onClick={() => setView("booking")}
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-ember px-6 sm:px-7 py-3 sm:py-3.5 text-sm sm:text-base font-semibold text-primary-foreground shadow-lg shadow-black/25 transition hover:bg-ember-dark active:scale-[0.98]"
              >
                Check availability
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <button
                onClick={() => setView("cottage")}
                className="rounded-full border border-[#faf7ec]/40 px-6 sm:px-7 py-3 sm:py-3.5 text-sm sm:text-base font-semibold text-[#faf7ec] text-center backdrop-blur-sm transition hover:bg-[#faf7ec]/15"
              >
                Explore {current.shortName}
              </button>
            </div>
            <div className="anim-fade-up-3 mt-6 sm:mt-7 flex flex-wrap items-center gap-2 sm:gap-x-3 sm:gap-y-2 text-xs sm:text-sm text-[#faf7ec]/90">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-3 py-1 font-semibold text-emerald-300 backdrop-blur-sm text-xs">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Best Rate Guaranteed · Save up to 15% Direct
              </span>
              {reviewStats && reviewStats.total > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#faf7ec]/12 px-3 py-1 backdrop-blur-sm">
                  <Stars rating={reviewStats.average} className="[&_svg]:h-3.5 [&_svg]:w-3.5" />
                  <span className="font-semibold">{reviewStats.average.toFixed(1)}</span> · {reviewStats.total}{" "}
                  {reviewStats.total === 1 ? "review" : "reviews"}
                </span>
              )}
              <span className="inline-flex items-center rounded-full bg-[#faf7ec]/15 px-3 py-1 font-semibold text-gold backdrop-blur-sm">
                Rooms from {formatINR(getDynamicRoomStartingRate(current.id, pricingConfig))}/night
              </span>
              <span className="inline-flex items-center rounded-full bg-[#faf7ec]/12 px-3 py-1 backdrop-blur-sm">
                Entire villa starts from {formatINR(getDynamicVillaRate(current.id, pricingConfig))} · sleeps {getDynamicVillaMaxGuests(current.id, pricingConfig)} adults
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Quick stats bar ── */}
      <section className="border-b border-border bg-card w-full max-w-full">
        <div className="mx-auto grid max-w-6xl grid-cols-2 px-3 sm:grid-cols-4 sm:divide-x sm:divide-border sm:px-6 w-full max-w-full">
          {[
            { icon: <BedDouble className="h-5 w-5 text-ember" />, top: "2 Boutique Retreats", sub: "VC Royal Misty & Royal Blossom" },
            { icon: <Users className="h-5 w-5 text-ember" />, top: "Private Stays or Entire Villa", sub: "From individual rooms to full private groups" },
            { icon: <Mountain className="h-5 w-5 text-ember" />, top: "Mountain & Valley Views", sub: "1,850 m in Coonoor, Nilgiris" },
            { icon: <Flame className="h-5 w-5 text-ember" />, top: "Bonfire & Fresh Breakfast", sub: "Home-style food on the house" },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-2 sm:gap-3 px-2 py-4 sm:px-5 min-w-0">
              <div className="hidden sm:block shrink-0">{s.icon}</div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-bark truncate">{s.top}</p>
                <p className="text-[11px] sm:text-xs text-muted-foreground truncate">{s.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Our Distinct Properties Showcase ── */}
      <section className="bg-sand/35 py-16 sm:py-24 border-b border-border">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl text-center mx-auto mb-12 sm:mb-16">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember">
              The VC Cottages Collection
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-bark sm:text-5xl">
              Our Hilltop Sanctuaries
            </h2>
            <p className="mt-4 text-sm sm:text-base text-cocoa leading-relaxed">
              Two distinctive properties located near Bengal Tea Factory in Coonoor. Whether you want a 5-bedroom retreat with a 360° rooftop terrace or a peaceful 4-bedroom blossom garden villa, enjoy authentic Nilgiris hospitality.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {PROPERTIES.map((prop) => {
              const isSelected = prop.id === selectedPropertyId;
              return (
                <div
                  key={prop.id}
                  className={cn(
                    "group relative overflow-hidden rounded-3xl border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl flex flex-col justify-between",
                    isSelected ? "border-gold-deep ring-2 ring-gold-deep/30" : "border-border"
                  )}
                >
                  <div>
                    {/* Image Header with Badges */}
                    <div className="relative aspect-16/10 w-full overflow-hidden bg-sand">
                      <img
                        src={prop.heroImage}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = "/images/royal-misty/exterior.webp";
                        }}
                        alt={prop.name}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                      <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                        <span className="rounded-full bg-bark/85 px-3 py-1 text-xs font-bold text-cream backdrop-blur-md">
                          {prop.bedrooms} Bedrooms · {prop.baths} Baths
                        </span>
                        <span className="rounded-full bg-gold-deep/90 px-3 py-1 text-xs font-bold text-white backdrop-blur-md">
                          Starts from {getDynamicVillaIncludedGuests(prop.id, pricingConfig)} adults · Max {getDynamicVillaMaxGuests(prop.id, pricingConfig)}
                        </span>
                      </div>
                      <div className="absolute bottom-4 left-4 right-4 text-white">
                        <h3 className="font-display text-2xl font-semibold sm:text-3xl text-white">
                          {prop.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-white/80">
                          <MapPin className="h-3.5 w-3.5 text-gold" />
                          {prop.location}
                        </p>
                      </div>
                    </div>

                    {/* Property Specs & Highlights */}
                    <div className="p-6">
                      <p className="text-sm leading-relaxed text-cocoa line-clamp-3">
                        {prop.description}
                      </p>

                      <div className="mt-6 grid grid-cols-1 min-[440px]:grid-cols-2 gap-3 rounded-2xl bg-sand/60 p-3.5 sm:p-4 border border-border/80 w-full max-w-full">
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Private Rooms
                          </div>
                          <div className="mt-1 text-lg font-bold text-bark">
                            starts from {formatINR(getDynamicRoomStartingRate(prop.id, pricingConfig))}
                            <span className="text-xs font-normal text-muted-foreground"> /night</span>
                          </div>
                          <div className="text-[11px] text-cocoa">
                            {prop.id === "vc-royal-blossom" ? "GF & Balcony FF · Breakfast included" : "Step-free GF & Balcony FF · Breakfast included"}
                          </div>
                        </div>

                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                            Entire Villa
                          </div>
                          <div className="mt-1 text-lg font-bold text-ember">
                            starts from {formatINR(getDynamicVillaRate(prop.id, pricingConfig))}
                            <span className="text-xs font-normal text-muted-foreground"> /night</span>
                          </div>
                          <div className="text-[11px] text-cocoa">
                            Starts from {getDynamicVillaIncludedGuests(prop.id, pricingConfig)} adults · {formatINR(getDynamicExtraGuestFee(prop.id, pricingConfig))}/extra adult · {prop.id === "vc-royal-blossom" ? "Free extra beds" : "Free driver room"}
                          </div>
                        </div>
                      </div>

                      {/* Key features */}
                      <div className="mt-4 flex flex-wrap gap-2 text-xs text-cocoa">
                        <span className="inline-flex items-center gap-1 rounded-full bg-sand px-3 py-1">
                          <ChefHat className="h-3.5 w-3.5 text-ember" /> Complimentary breakfast
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-sand px-3 py-1">
                          <Flame className="h-3.5 w-3.5 text-ember" /> Bonfire corner
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-sand px-3 py-1">
                          <Wifi className="h-3.5 w-3.5 text-ember" /> 40 Mbps Wi-Fi
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="p-6 pt-0 flex flex-col sm:flex-row items-center gap-3">
                    <button
                      onClick={() => {
                        setSelectedProperty(prop.id);
                        setView("booking");
                      }}
                      className="w-full sm:flex-1 rounded-full bg-ember py-3 px-5 text-center text-sm font-semibold text-primary-foreground shadow-md transition hover:bg-ember-dark active:scale-[0.98]"
                    >
                      Book this property
                    </button>
                    <button
                      onClick={() => {
                        setSelectedProperty(prop.id);
                        setView("cottage");
                      }}
                      className="w-full sm:w-auto rounded-full border border-border py-3 px-5 text-center text-sm font-semibold text-bark hover:bg-sand transition"
                    >
                      Explore details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Intro split ── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember">{current.shortName}</p>
            <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-bark sm:text-4xl">
              Three days here slow time right down
            </h2>
            <p className="mt-5 leading-relaxed text-cocoa">{current.description}</p>
            <p className="mt-4 leading-relaxed text-cocoa">
              Weekends are what we keep this place for. Arrive by afternoon to tea and hot
              pakoras on the balcony as the mist fills the valley, spend Saturday on the tea
              trail or watching the toy train cross the viaduct, and leave Sunday with a jar
              of homemade chocolate and forest-honey from our neighbours. Everything —
              firewood, linens, breakfast — is thought through before you arrive.
            </p>
            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:max-w-md">
              {[
                { icon: <Bath className="h-4 w-4 text-ember" />, t: `Check-in ${current.checkInWindow} · out ${current.checkOutTime}` },
                { icon: <CalendarCheck className="h-4 w-4 text-ember" />, t: "Fast booking confirmation · Verified by Reception" },
                { icon: <ChefHat className="h-4 w-4 text-ember" />, t: "Home-style Nilgiris breakfast" },
                { icon: <MessageCircle className="h-4 w-4 text-ember" />, t: `Reception replies ${current.responseTime}` },
              ].map((i, idx) => (
                <p key={idx} className="flex items-center gap-2 text-sm font-medium text-bark">
                  {i.icon} {i.t}
                </p>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <img
              src={current.photos[2]?.url || current.heroImage}
              onError={hideSelf}
              alt={current.photos[2]?.caption || current.name}
              className="h-48 w-full rounded-xl object-cover shadow-md sm:h-64"
            />
            <img
              src={current.photos[4]?.url || current.heroImageHover}
              onError={hideSelf}
              alt={current.photos[4]?.caption || current.name}
              className="mt-8 h-48 w-full rounded-xl object-cover shadow-md sm:h-64"
            />
            <img
              src={current.photos[5]?.url || current.heroImage}
              onError={hideSelf}
              alt={current.photos[5]?.caption || current.name}
              className="-mt-4 h-44 w-full rounded-xl object-cover shadow-md sm:h-56"
            />
            <img
              src={current.photos[1]?.url || current.heroImageHover}
              onError={hideSelf}
              alt={current.photos[1]?.caption || current.name}
              className="mt-4 h-44 w-full rounded-xl object-cover shadow-md sm:h-56"
            />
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
              Life at VC Cottages
            </h2>
          </div>
          <button
            onClick={() => setView("gallery")}
            className="hidden items-center gap-1.5 text-sm font-semibold text-ember hover:underline sm:inline-flex"
          >
            View all photos
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {current.photos.slice(0, 4).map((p, idx) => (
            <div key={idx} className="group relative overflow-hidden rounded-2xl shadow-sm">
              <img
                src={p.url}
                onError={hideSelf}
                alt={p.caption}
                className="h-44 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-60"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
              <p className="absolute bottom-3 left-3 right-3 text-xs font-medium text-cream opacity-0 transition group-hover:opacity-100 line-clamp-1">
                {p.caption}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Reviews strip ── */}
      <section className="border-t border-border bg-card py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember">Guest reviews</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-bark sm:text-4xl">
                What guests remember
              </h2>
            </div>
            <button
              onClick={() => setView("reviews")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ember hover:underline"
            >
              See all reviews & Google rating
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {reviews.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-border bg-sand/20 p-8 text-center">
              <p className="text-sm font-medium text-bark">
                Guest stories appear here as stays are reviewed.
              </p>
              <button
                onClick={() => setView("reviews")}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-ember px-5 py-2 text-xs font-semibold text-primary-foreground transition hover:bg-ember-dark"
              >
                Read &amp; write a review <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="mt-10 grid gap-6 sm:grid-cols-3">
              {reviews.slice(0, 3).map((r) => (
                <div key={r.id} className="rounded-2xl border border-border bg-sand/30 p-6 flex flex-col justify-between">
                  <div>
                    <Stars rating={r.rating} />
                    <p className="mt-4 text-sm leading-relaxed text-cocoa italic">&ldquo;{r.text}&rdquo;</p>
                  </div>
                  <div className="mt-6 flex items-center gap-3 border-t border-border/60 pt-4">
                    <div
                      className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: `hsl(${r.avatarHue ?? 25}, 65%, 45%)` }}
                    >
                      {r.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-bark">{r.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {[r.city, r.stayDate].filter(Boolean).join(" · ") || "Verified Guest"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── CTA banner ── */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 overflow-hidden">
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
              Book your stay — from {formatINR(startingRateAll)}/night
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
