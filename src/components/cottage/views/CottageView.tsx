"use client";

import { useEffect, useState, useMemo } from "react";
import { useStore } from "@/lib/store";
import {
  COTTAGE,
  PROPERTIES,
  getProperty,
  PHOTOS,
  AMENITIES,
  HIGHLIGHTS,
  PRICING,
  formatINR,
  formatDateShort,
  nightsBetween,
  quoteStay,
  minNightsFor,
  eachNight,
  deriveRoomIdsFromSelections,
  formatRoomsListText,
  normalizeRoomSelections,
  resolveRoomSelections,
  totalSelectedRooms,
  type BookingMode,
  type RoomSelectionItem,
} from "@/lib/cottage";
import {
  calculateDynamicQuote,
  getDynamicVillaRate,
  getDynamicRoomStartingRate,
  getDynamicRoomRate,
  getDynamicVillaIncludedGuests,
  getDynamicVillaMaxGuests,
  getDynamicMaxGuests,
  getDynamicExtraGuestFee,
} from "@/lib/pricingEngine";
import { Stars, RatingBadge } from "../Stars";
import AvailabilityCalendar from "../AvailabilityCalendar";
import PanoramaCard from "../PanoramaCard";
import TaxiSection from "../TaxiSection";
import {
  Mountain, Flame, Wifi, ChefHat, Car, UtensilsCrossed, BedDouble, ShowerHead,
  FlameKindling, Trees, Dog, WashingMachine, Music, Sparkles, ChevronDown, ShieldCheck,
  Clock, MapPin, CalendarCheck, Users, BadgeCheck, Leaf, X, Tv, Telescope, KeyRound,
  Building2, Images, Maximize2,
} from "lucide-react";
import { cn } from "@/lib/utils";

const AMENITY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Mountain, Flame, Wifi, ChefHat, Car, UtensilsCrossed, BedDouble, ShowerHead,
  FlameKindling, Trees, Dog, WashingMachine, Music, Sparkles, Tv, Telescope, KeyRound,
};

const HIGHLIGHT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  CliffsideDeck: Mountain, Hearth: Flame, Chef: ChefHat, Trail: Trees,
};

type NightInventory = {
  remainingTotal: number;
  remainingByType: Record<string, number>;
};
type Availability = {
  roomUnavailable: string[];
  villaUnavailable: string[];
  nightInventory?: Record<string, NightInventory>;
};

export default function CottageView() {
  const {
    setView, setDraft, draft, openLightbox, setLightboxPhotos, selectedPropertyId, setSelectedProperty,
    pricingConfig, seasonalRules, fetchPricing, reviews, reviewStats, fetchReviews,
  } = useStore();
  const current = getProperty(selectedPropertyId);
  const other = PROPERTIES.find((p) => p.id !== selectedPropertyId) || PROPERTIES[0];

  useEffect(() => {
    fetchPricing();
    fetchReviews();
  }, [fetchPricing, fetchReviews]);

  const [roomUnavail, setRoomUnavail] = useState<Set<string>>(new Set());
  const [villaUnavail, setVillaUnavail] = useState<Set<string>>(new Set());
  const [nightInventory, setNightInventory] = useState<Record<string, NightInventory>>({});
  const [loadingAvail, setLoadingAvail] = useState(true);
  const [showAllAmenities, setShowAllAmenities] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [dynamicPhotos, setDynamicPhotos] = useState<{ url: string; caption: string }[]>([]);

  useEffect(() => {
    let live = true;
    fetch(`/api/property-images?propertyId=${current.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (live && d.ok && Array.isArray(d.images)) {
          setDynamicPhotos(
            d.images.map((img: any) => ({
              url: img.url,
              caption: img.caption || current.name,
            }))
          );
        }
      })
      .catch(() => { });
    return () => {
      live = false;
    };
  }, [current.id, current.name]);

  const allPhotos = useMemo(() => {
    const combined = [...dynamicPhotos, ...current.photos];
    const seen = new Set<string>();
    return combined.filter((p) => {
      if (!p.url || seen.has(p.url)) return false;
      seen.add(p.url);
      return true;
    });
  }, [dynamicPhotos, current.photos]);

  useEffect(() => {
    setLightboxPhotos(allPhotos.map((p) => ({ url: p.url, caption: p.caption })));
  }, [setLightboxPhotos, allPhotos]);

  useEffect(() => {
    let live = true;
    fetch(`/api/availability?property=${current.id}`)
      .then((r) => r.json())
      .then((d: Availability) => {
        if (live) {
          setRoomUnavail(new Set(d.roomUnavailable ?? []));
          setVillaUnavail(new Set(d.villaUnavailable ?? []));
          setNightInventory(d.nightInventory && typeof d.nightInventory === "object" ? d.nightInventory : {});
        }
      })
      .catch(() => { })
      .finally(() => live && setLoadingAvail(false));
    return () => {
      live = false;
    };
  }, [current.id]);

  const avail = draft.mode === "room" ? roomUnavail : villaUnavail;

  const openGallery = () => {
    setLightboxPhotos(allPhotos.map((p) => ({ url: p.url, caption: p.caption })));
    openLightbox(0);
  };

  const goBooking = () => {
    setDraft({ checkIn: draft.checkIn, checkOut: draft.checkOut, propertyId: current.id });
    setView("booking");
  };

  const main = allPhotos[0] || { url: current.heroImage, caption: current.name };
  const side = allPhotos.slice(1, 6);

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 pb-28 pt-6 lg:pb-16 w-full max-w-full min-w-0 overflow-x-hidden">
      {/* ── Property Switcher Banner ── */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-deep/30 bg-gold-deep/10 p-3 sm:px-5">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-gold-deep shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-bark">
            Currently Viewing: <span className="text-gold-deep font-bold">{current.name}</span>
          </span>
          <span className="hidden sm:inline-block rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-medium text-cocoa">
            {current.bedrooms} Bedrooms · Starts from {getDynamicVillaIncludedGuests(current.id, pricingConfig)} Adults (Max {getDynamicVillaMaxGuests(current.id, pricingConfig)})
          </span>
        </div>
        <button
          onClick={() => {
            setSelectedProperty(other.id);
          }}
          className="w-full sm:w-auto text-center rounded-full bg-card border border-border px-4 py-1.5 text-xs font-semibold text-bark shadow-2xs hover:bg-sand transition"
        >
          Switch to {other.shortName} →
        </button>
      </div>
      {/* ── Photo mosaic ── */}
      <section className="relative">
        <button
          onClick={openGallery}
          className="group relative block w-full overflow-hidden rounded-2xl"
          aria-label="Open photo gallery"
        >
          <img
            src={main.url}
            alt={main.caption}
            className="h-64 w-full object-cover transition duration-500 group-hover:scale-[1.02] sm:h-96"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-[#142a1d]/50 via-transparent to-transparent" />
          <span className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 max-w-[calc(100%-110px)] sm:max-w-none truncate rounded-full bg-cream/90 px-3.5 py-1.5 text-xs font-semibold text-bark backdrop-blur">
            {main.caption}
          </span>
          <span className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 flex items-center gap-1.5 rounded-full bg-bark/85 text-cream border border-white/20 px-3.5 py-1.5 text-xs font-semibold shadow-lg backdrop-blur transition hover:bg-bark active:scale-95">
            <Images className="h-3.5 w-3.5 text-gold" />
            <span>View all ({allPhotos.length})</span>
          </span>
        </button>
        <div className="mt-2 grid grid-cols-3 gap-2 sm:mt-3 sm:gap-3">
          {side.map((p, i) => (
            <button
              key={p.url}
              onClick={() => {
                setLightboxPhotos(allPhotos.map((x) => ({ url: x.url, caption: x.caption })));
                openLightbox(i + 1);
              }}
              className="group relative overflow-hidden rounded-xl"
              aria-label={`Open photo: ${p.caption}`}
            >
              <img
                src={p.url}
                alt={p.caption}
                className="h-24 w-full object-cover transition duration-500 group-hover:scale-105 sm:h-44"
              />
              {i === side.length - 1 && allPhotos.length > 5 && (
                <span className="absolute inset-0 flex items-center justify-center bg-bark/55 text-xs sm:text-sm font-semibold text-cream backdrop-blur-[2px]">
                  +{allPhotos.length - 5} photos
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* ── 360° virtual tour (only shown if property has panorama) ── */}
      {current.panoramaEmbed && (
        <PanoramaCard
          embedUrl={current.panoramaEmbed}
          posterUrl={current.panoramaPoster}
          title={`${current.shortName} · 360° Rooftop & Hills View`}
        />
      )}

      <div className="mt-6 sm:mt-10 grid w-full max-w-full min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* ── Main column ── */}
        <div className="w-full max-w-full min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 w-full max-w-full min-w-0">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-pine-soft px-3 py-1 text-xs font-semibold text-pine">
                  <BadgeCheck className="h-3.5 w-3.5" />{" "}
                  {reviewStats && reviewStats.total > 0
                    ? `Guest favourite · ${reviewStats.average.toFixed(1)}/5`
                    : "Direct Boutique Retreat"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-ember-soft px-3 py-1 text-xs font-semibold text-ember">
                  <Leaf className="h-3.5 w-3.5" /> {current.propertyType}
                </span>
              </div>
              <h1 className="mt-3 font-display text-2xl sm:text-4xl font-semibold text-bark break-words">
                {current.name}
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4" /> {current.location}
                </span>
                {reviewStats && reviewStats.total > 0 && (
                  <RatingBadge rating={reviewStats.average} reviewCount={reviewStats.total} />
                )}
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shrink-0">
              <span className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-ember font-display text-base sm:text-lg font-bold text-primary-foreground">
                {current.host.initials}
              </span>
              <div>
                <p className="text-sm font-semibold text-bark">{current.host.name}</p>
                <p className="text-xs text-muted-foreground">
                  <Clock className="mr-1 inline h-3 w-3" />
                  Responds {current.responseTime}
                </p>
              </div>
            </div>
          </div>

          {/* Key Specs: 2-column grid on mobile, flex on desktop */}
          <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-x-5 sm:gap-y-2 border-y border-border py-4 text-xs sm:text-sm font-medium text-cocoa w-full max-w-full min-w-0">
            <div className="flex items-center gap-2 rounded-xl bg-sand/40 p-2 sm:bg-transparent sm:p-0 min-w-0">
              <Users className="h-4 w-4 text-ember shrink-0" />
              <span className="truncate">Starts from {getDynamicVillaIncludedGuests(current.id, pricingConfig)} adults (up to {getDynamicVillaMaxGuests(current.id, pricingConfig)})</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-sand/40 p-2 sm:bg-transparent sm:p-0 min-w-0">
              <BedDouble className="h-4 w-4 text-ember shrink-0" />
              <span className="truncate">{current.bedrooms} beds · {current.beds} beds</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-sand/40 p-2 sm:bg-transparent sm:p-0 min-w-0">
              <ShowerHead className="h-4 w-4 text-ember shrink-0" />
              <span className="truncate">{current.baths} attached baths</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-sand/40 p-2 sm:bg-transparent sm:p-0 col-span-2 sm:col-span-1 min-w-0">
              <CalendarCheck className="h-4 w-4 text-ember shrink-0" />
              <span className="truncate">In {current.checkInWindow} · Out {current.checkOutTime}</span>
            </div>
          </div>

          {/* Highlights */}
          <section className="mt-8 sm:mt-10 w-full max-w-full min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-bark">What makes it special</h2>
            <div className="mt-4 sm:mt-5 grid gap-3 sm:gap-5 sm:grid-cols-2 w-full max-w-full min-w-0">
              {HIGHLIGHTS.map((h) => {
                const Icon = HIGHLIGHT_ICONS[h.icon] ?? Sparkles;
                return (
                  <div key={h.title} className="flex gap-3.5 rounded-xl bg-sand/50 p-3.5 sm:p-4 w-full max-w-full min-w-0 items-start">
                    <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-lg bg-card text-ember shadow-xs mt-0.5">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-bark">{h.title}</h3>
                      <p className="mt-1 text-xs sm:text-sm leading-relaxed text-cocoa break-words">{h.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Description */}
          <section className="mt-8 sm:mt-10 w-full max-w-full min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-bark">About this space</h2>
            <p className="mt-3 leading-relaxed text-cocoa text-sm sm:text-base break-words">{current.description}</p>
            <p className="mt-3 leading-relaxed text-cocoa text-sm sm:text-base break-words">
              The retreat sleeps up to {getDynamicVillaMaxGuests(current.id, pricingConfig)} adults across {current.bedrooms} comfortable bedrooms — and
              every bedroom has its own attached bathroom and toilet, so nobody queues in
              the morning. Rooms are finished in warm woods: comfy double
              beds with premium linen, wall-mounted TVs, wardrobes and bedside
              lamps, and the upper-floor balconies look out over the hills as the dusk
              light fades. The ground-floor rooms step right out towards the garden sit-out,
              and every bathroom is stocked with 24×7 hot water. The bonfire corner is where
              evenings end — chairs in a circle, flames up, chilly Nilgiris hills all around.
            </p>
          </section>

          {/* Bedrooms & Layout */}
          <section className="mt-8 sm:mt-10 w-full max-w-full min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-bark">Bedrooms &amp; Layout</h2>
            <div className="mt-4 sm:mt-5 space-y-4 sm:space-y-5 w-full max-w-full min-w-0">
              {current.floors.map((fl) => (
                <div key={fl.id} className="rounded-2xl border border-border bg-card p-3.5 sm:p-5 w-full max-w-full min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 border-b border-border pb-3 w-full max-w-full min-w-0">
                    <h3 className="font-display text-base sm:text-lg font-bold text-bark">{fl.label}</h3>
                    <span className="text-xs text-muted-foreground break-words">{fl.tagline}</span>
                  </div>
                  <div className="mt-3 sm:mt-4 grid gap-3 sm:grid-cols-2 w-full max-w-full min-w-0">
                    {fl.rooms.map((rm) => (
                      <div key={rm.id} className="flex gap-2.5 sm:gap-3 rounded-xl border border-border/80 bg-sand/30 p-2.5 sm:p-3 items-center w-full max-w-full min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            const foundIdx = allPhotos.findIndex((p) => p.url === rm.photo);
                            if (foundIdx >= 0) {
                              openLightbox(foundIdx);
                            } else {
                              const curRoomRate = getDynamicRoomRate(current.id, rm.roomTypeId, pricingConfig);
                              setLightboxPhotos([
                                ...allPhotos,
                                { url: rm.photo, caption: `${rm.label} · ${fl.label} · ₹${curRoomRate.toLocaleString("en-IN")}/night` }
                              ]);
                              openLightbox(allPhotos.length);
                            }
                          }}
                          className="group relative shrink-0 rounded-lg overflow-hidden focus:outline-hidden focus:ring-2 focus:ring-gold"
                          title={`View photo of ${rm.label}`}
                          aria-label={`View photo of ${rm.label}`}
                        >
                          <img
                            src={rm.photo}
                            alt={rm.label}
                            className="h-20 w-20 sm:w-24 rounded-lg object-cover transition-transform group-hover:scale-105"
                          />
                          <span className="absolute bottom-1 right-1 flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full bg-black/70 text-white backdrop-blur shadow-xs">
                            <Maximize2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                          </span>
                        </button>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-bold text-bark truncate">{rm.label}</h4>
                          <p className="text-xs text-muted-foreground truncate">{rm.bed}</p>
                          <p className="mt-0.5 text-xs font-semibold text-ember">
                            ₹{getDynamicRoomRate(current.id, rm.roomTypeId, pricingConfig).toLocaleString("en-IN")}/night
                          </p>
                          <p className="mt-0.5 text-[11px] text-cocoa leading-tight line-clamp-2 break-words">{rm.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Amenities */}
          <section className="mt-8 sm:mt-10">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-bark">
              What this place offers
            </h2>
            <div className="mt-4 sm:mt-5 grid gap-x-8 gap-y-3.5 sm:grid-cols-2">
              {(showAllAmenities ? AMENITIES : AMENITIES.slice(0, 8)).map((a) => {
                const Icon = AMENITY_ICONS[a.icon] ?? Sparkles;
                return (
                  <div key={a.label} className="flex items-start gap-3">
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-cocoa" />
                    <div>
                      <p className="text-sm font-medium text-bark">{a.label}</p>
                      {a.note && <p className="text-xs text-muted-foreground">{a.note}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              onClick={() => setShowAllAmenities(!showAllAmenities)}
              className="mt-6 flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-full border border-bark px-5 py-2.5 text-sm font-semibold text-bark transition hover:bg-sand"
            >
              {showAllAmenities ? "Show less" : `Show all ${AMENITIES.length} amenities`}
              <ChevronDown className={cn("h-4 w-4 transition-transform", showAllAmenities && "rotate-180")} />
            </button>
          </section>

          {/* Taxi & transfers */}
          <TaxiSection />

          {/* Availability */}
          <section className="mt-8 sm:mt-12 w-full max-w-full min-w-0" id="availability">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-bark">Availability · {current.shortName}</h2>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground break-words">
              Crossed-out dates are booked or blocked — shown for{" "}
              {draft.mode === "room" ? "bedroom" : "entire-villa"} bookings. Maximum{" "}
              {current.maxNights} nights per booking.
            </p>
            <div className="mt-4 sm:mt-5 rounded-2xl border border-border bg-card p-3 sm:p-6 w-full max-w-full min-w-0 overflow-hidden">
              {loadingAvail ? (
                <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                  Loading calendar…
                </div>
              ) : (
                <AvailabilityCalendar
                  unavailable={avail}
                  checkIn={draft.checkIn}
                  checkOut={draft.checkOut}
                  onPick={(ci, co) => setDraft({ checkIn: ci, checkOut: co, propertyId: current.id })}
                  months={2}
                  minNights={minNightsFor(draft.mode, current.id)}
                  maxNights={current.maxNights}
                />
              )}
              {draft.checkIn && draft.checkOut && (
                <button
                  onClick={goBooking}
                  className="mt-5 w-full rounded-xl bg-ember py-3.5 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark active:scale-[0.99] sm:w-auto sm:px-10"
                >
                  Continue to book {current.shortName} →
                </button>
              )}
            </div>
          </section>

          {/* House rules */}
          <section className="mt-8 sm:mt-12 w-full max-w-full min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-bark">House rules &amp; policies</h2>
            <div className="mt-4 sm:mt-5 grid gap-3 sm:gap-4 sm:grid-cols-3 w-full max-w-full min-w-0">
              {[
                { icon: <Clock className="h-5 w-5 text-ember" />, t: "Check-in / out", d: `Standard check-in ${current.checkInWindow} · check-out ${current.checkOutTime}. Early check-in on request.` },
                { icon: <ShieldCheck className="h-5 w-5 text-ember" />, t: "Cancellation", d: "Free cancellation up to 24 hours before check-in — full refund. Within 24 hours or no-show: non-refundable." },
                { icon: <Users className="h-5 w-5 text-ember" />, t: "Good to know", d: "Smoking indoors not allowed. Pets are not permitted. Quiet hours 10 PM – 7 AM. Parties in the outdoor sit-out area till 10 PM only." },
              ].map((r) => (
                <div key={r.t} className="rounded-xl border border-border bg-card p-4 sm:p-5 w-full max-w-full min-w-0">
                  {r.icon}
                  <h3 className="mt-2.5 sm:mt-3 text-sm font-semibold text-bark">{r.t}</h3>
                  <p className="mt-1 text-xs sm:text-sm leading-relaxed text-cocoa break-words">{r.d}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Reviews */}
          <section className="mt-8 sm:mt-12 w-full max-w-full min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 w-full max-w-full min-w-0">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-bark">
                  {reviewStats && reviewStats.total > 0 ? (
                    <>
                      <Stars rating={reviewStats.average} className="mr-2 inline-flex" />
                      {reviewStats.average.toFixed(1)} · {reviewStats.total}{" "}
                      {reviewStats.total === 1 ? "review" : "reviews"}
                    </>
                  ) : (
                    "Guest reviews"
                  )}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Verified guest feedback &amp; Google Maps reviews
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setView("reviews")}
                  className="flex-1 sm:flex-initial text-center rounded-full bg-gradient-to-r from-[#d4af37] via-[#f3c959] to-[#c88a1b] px-4 py-2 text-xs font-bold text-[#140e04] shadow-xs hover:brightness-105 active:scale-95 transition-all"
                >
                  Write a Review
                </button>
                <a
                  href={current.googleReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-initial text-center rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                >
                  Review on Google ↗
                </a>
              </div>
            </div>
            {reviews.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-border bg-card p-6 text-center text-xs text-muted-foreground">
                No guest reviews recorded yet — be the first to share your experience after your stay.
              </div>
            ) : (
              <div className="mt-5 sm:mt-6 grid gap-4 sm:gap-5 sm:grid-cols-2 w-full max-w-full min-w-0">
                {(showAllReviews ? reviews : reviews.slice(0, 4)).map((r) => (
                  <figure key={r.id} className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-2xs w-full max-w-full min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-2xs"
                          style={{ backgroundColor: `hsl(${r.avatarHue ?? 35} 55% 38%)` }}
                        >
                          {r.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-foreground truncate">{r.name}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {[r.city, r.stayDate].filter(Boolean).join(" · ") || "Verified Stay"}
                          </p>
                        </div>
                      </div>
                      <Stars rating={r.rating} />
                    </div>
                    <blockquote className="mt-3 sm:mt-4 text-xs sm:text-sm leading-relaxed text-foreground/85 border-l-2 border-gold/40 pl-3 italic break-words">
                      “{r.text}”
                    </blockquote>
                  </figure>
                ))}
              </div>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={() => setView("reviews")}
                className="w-full sm:w-auto justify-center inline-flex items-center gap-1.5 rounded-full border border-border bg-card hover:bg-muted px-5 py-2.5 text-sm font-semibold text-foreground transition-colors shadow-2xs"
              >
                Explore all customer &amp; Google reviews →
              </button>
            </div>
          </section>

          {/* Location */}
          <section className="mt-8 sm:mt-12 w-full max-w-full min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-bark">Where you&apos;ll be</h2>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-cocoa break-words">
              {current.address} — 10 minutes from Coonoor station and Sim&apos;s Park, 20
              minutes from Ooty town. Dolphin&apos;s Nose and Lamb&apos;s Rock viewpoints are a
              15-minute drive, and the Nilgiri Mountain Railway&apos;s viaduct crossing lies
              right below the estate.
            </p>
            <div className="mt-4 sm:mt-5 overflow-hidden rounded-2xl border border-border w-full max-w-full min-w-0">
              <iframe
                title={`Map — ${current.name}`}
                src={current.mapEmbed}
                className="h-64 sm:h-72 w-full max-w-full"
                loading="lazy"
              />
            </div>
          </section>
        </div>

        {/* ── Desktop booking widget ── */}
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <BookingWidget property={current} unavailable={avail} nightInventory={nightInventory} loading={loadingAvail} />
          </div>
        </aside>
      </div>

      {/* ── Mobile sticky booking bar ── */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(20,42,29,0.14)] backdrop-blur lg:hidden w-full max-w-full">
        <div className="flex items-center justify-between gap-2 px-1 max-w-full">
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-bold text-bark truncate">
              from {formatINR(getDynamicRoomStartingRate(current.id, pricingConfig))}
              <span className="text-[11px] sm:text-xs font-normal text-muted-foreground"> / room · villa starts from {formatINR(getDynamicVillaRate(current.id, pricingConfig))}</span>
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {draft.checkIn && draft.checkOut ? (
                <span className="font-semibold text-ember">
                  {formatDateShort(draft.checkIn)} → {formatDateShort(draft.checkOut)} ({nightsBetween(draft.checkIn, draft.checkOut)}n)
                </span>
              ) : reviewStats && reviewStats.total > 0 ? (
                <>
                  <Stars rating={reviewStats.average} className="mr-1 inline-flex [&_svg]:h-3 [&_svg]:w-3" />
                  {reviewStats.total} {reviewStats.total === 1 ? "review" : "reviews"}
                </>
              ) : (
                "Complimentary breakfast included"
              )}
            </p>
          </div>
          <button
            onClick={() => {
              setDraft({ propertyId: current.id });
              setView("booking");
            }}
            className="shrink-0 rounded-full bg-ember px-5 sm:px-7 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-primary-foreground shadow transition hover:bg-ember-dark active:scale-[0.98]"
          >
            {draft.checkIn && draft.checkOut ? "Book stay" : "Reserve"}
          </button>
        </div>
      </div>
    </div>
  );
}

function BookingWidget({
  property,
  unavailable,
  nightInventory,
  loading,
}: {
  property: ReturnType<typeof getProperty>;
  unavailable: Set<string>;
  nightInventory: Record<string, NightInventory>;
  loading: boolean;
}) {
  const { draft, setDraft, setView, pricingConfig, seasonalRules, reviewStats } = useStore();
  const [openCal, setOpenCal] = useState(false);
  const [openGuests, setOpenGuests] = useState(false);
  const [openRooms, setOpenRooms] = useState(false);
  const mode: BookingMode = draft.mode;

  const currentPricing = pricingConfig[property.id];
  const startingRoomRate = getDynamicRoomStartingRate(property.id, pricingConfig);
  const currentVillaRate = getDynamicVillaRate(property.id, pricingConfig);

  const activeSelections = useMemo<RoomSelectionItem[]>(() => {
    const normalized = normalizeRoomSelections(draft.roomSelections, property.id);
    if (normalized.length > 0) return normalized;
    return resolveRoomSelections(undefined, property.id, draft.roomTypeId);
  }, [draft.roomSelections, draft.roomTypeId, property.id]);

  const roomCount = Math.max(1, totalSelectedRooms(activeSelections));
  const maxGuests = getDynamicMaxGuests(mode, property.id, pricingConfig, roomCount);

  const rangeRemaining = useMemo(() => {
    const byType: Record<string, number> = {};
    for (const rt of property.roomTypes) byType[rt.id] = rt.count;
    let total = property.bedrooms;
    if (!draft.checkIn || !draft.checkOut) return { total, byType };
    for (const night of eachNight(draft.checkIn, draft.checkOut)) {
      const inv = nightInventory[night];
      if (!inv) continue;
      total = Math.min(total, inv.remainingTotal);
      for (const rt of property.roomTypes) {
        if (typeof inv.remainingByType[rt.id] === "number") {
          byType[rt.id] = Math.min(byType[rt.id], inv.remainingByType[rt.id]);
        }
      }
    }
    return { total, byType };
  }, [draft.checkIn, draft.checkOut, property, nightInventory]);

  const widgetUnavailable = useMemo(() => {
    if (mode !== "room" || roomCount <= 1) return unavailable;
    const next = new Set<string>(unavailable);
    for (const [date, inv] of Object.entries(nightInventory)) {
      if (inv.remainingTotal < roomCount) {
        next.add(date);
        continue;
      }
      for (const sel of activeSelections) {
        if ((inv.remainingByType[sel.roomTypeId] ?? 0) < sel.quantity) {
          next.add(date);
          break;
        }
      }
    }
    return next;
  }, [mode, roomCount, unavailable, nightInventory, activeSelections]);

  function updateRoomQty(roomTypeId: string, delta: number) {
    const map = new Map<string, number>(activeSelections.map((s) => [s.roomTypeId, s.quantity]));
    const cur = map.get(roomTypeId) ?? 0;
    const rt = property.roomTypes.find((r) => r.id === roomTypeId);
    if (!rt) return;
    const hasDates = Boolean(draft.checkIn && draft.checkOut);
    const maxForCat = hasDates ? (rangeRemaining.byType[roomTypeId] ?? 0) : rt.count;
    const nextQty = Math.max(0, Math.min(maxForCat, cur + delta));
    if (nextQty === cur) return;
    if (nextQty === 0) map.delete(roomTypeId);
    else map.set(roomTypeId, nextQty);

    const nextSels = normalizeRoomSelections(
      Array.from(map.entries()).map(([id, quantity]) => ({ roomTypeId: id, quantity })),
      property.id
    );
    if (totalSelectedRooms(nextSels) < 1) return; // keep at least 1 room in quick widget

    const nextCount = totalSelectedRooms(nextSels);
    const nextMax = getDynamicMaxGuests("room", property.id, pricingConfig, nextCount);
    setDraft({
      roomSelections: nextSels,
      selectedRoomIds: deriveRoomIdsFromSelections(nextSels, property.id),
      roomTypeId: nextSels[0].roomTypeId,
      guests: Math.min(Math.max(1, draft.guests), nextMax),
    });
  }

  const quote =
    draft.checkIn && draft.checkOut
      ? calculateDynamicQuote(
        draft.checkIn,
        draft.checkOut,
        draft.guests,
        mode,
        activeSelections[0]?.roomTypeId ?? draft.roomTypeId,
        property.id,
        currentPricing,
        seasonalRules,
        mode === "room" ? activeSelections : undefined
      ) ||
      quoteStay(
        draft.checkIn,
        draft.checkOut,
        draft.guests,
        mode,
        activeSelections[0]?.roomTypeId ?? draft.roomTypeId,
        property.id,
        currentPricing,
        mode === "room" ? activeSelections : undefined
      )
      : null;

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-lg shadow-bark/5">
      <div className="flex items-baseline justify-between">
        <p className="font-display text-2xl font-semibold text-bark">
          {mode === "room" ? (
            <>
              <span className="text-base font-normal text-muted-foreground">from </span>
              {formatINR(startingRoomRate)}
            </>
          ) : (
            <>
              <span className="text-base font-normal text-muted-foreground">starts from </span>
              {formatINR(currentVillaRate)}
            </>
          )}{" "}
          <span className="font-sans text-sm font-normal text-muted-foreground">
            / {mode === "room" ? "room" : "villa"} · night
          </span>
        </p>
        {reviewStats && reviewStats.total > 0 && (
          <span className="inline-flex items-center gap-1 text-sm">
            <span className="font-semibold">★ {reviewStats.average.toFixed(1)}</span>
            <span className="text-muted-foreground">· {reviewStats.total}</span>
          </span>
        )}
      </div>

      {/* mode switch */}
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-sand/60 p-1">
        {(["room", "villa"] as BookingMode[]).map((m) => (
          <button
            key={m}
            onClick={() =>
              setDraft({
                mode: m,
                checkIn: null,
                checkOut: null,
                guests: m === "villa" ? getDynamicVillaIncludedGuests(property.id, pricingConfig) : 2 * roomCount,
              })
            }
            className={cn(
              "rounded-lg px-3 py-2 text-sm font-semibold transition",
              mode === m ? "bg-card text-bark shadow-sm" : "text-cocoa hover:text-bark"
            )}
          >
            {m === "room" ? "Private rooms" : "Entire villa"}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {mode === "room"
          ? `From ${formatINR(startingRoomRate)}/room · book 1 or multiple rooms · breakfast included`
          : `Starts from ${getDynamicVillaIncludedGuests(property.id, pricingConfig)} adults (extra adults at ${formatINR(getDynamicExtraGuestFee(property.id, pricingConfig))}/night) · breakfast included`}
      </p>

      <div className="mt-4 overflow-hidden rounded-xl border border-border">
        <button
          onClick={() => { setOpenCal(!openCal); setOpenGuests(false); setOpenRooms(false); }}
          className="grid w-full grid-cols-2 divide-x divide-border text-left"
          aria-expanded={openCal}
        >
          <span className="px-4 py-3">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Check-in · {property.checkInWindow}
            </span>
            <span className="text-sm font-medium text-bark">{draft.checkIn ?? "Add date"}</span>
          </span>
          <span className="px-4 py-3">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Check-out · by {property.checkOutTime}
            </span>
            <span className="text-sm font-medium text-bark">{draft.checkOut ?? "Add date"}</span>
          </span>
        </button>
        {mode === "room" && (
          <button
            onClick={() => { setOpenRooms(!openRooms); setOpenCal(false); setOpenGuests(false); }}
            className="block w-full border-t border-border px-4 py-3 text-left"
            aria-expanded={openRooms}
          >
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Rooms ({roomCount} selected)
            </span>
            <span className="block truncate text-sm font-medium text-bark">
              {formatRoomsListText(activeSelections, property.id)}
            </span>
          </button>
        )}
        <button
          onClick={() => { setOpenGuests(!openGuests); setOpenCal(false); setOpenRooms(false); }}
          className="block w-full border-t border-border px-4 py-3 text-left"
          aria-expanded={openGuests}
        >
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Adults</span>
          <span className="text-sm font-medium text-bark">
            {draft.guests} adult{draft.guests > 1 ? "s" : ""}
          </span>
        </button>
      </div>

      {openCal && (
        <div className="mt-4 rounded-xl border border-border bg-cream/60 p-3">
          {loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading…</p>
          ) : (
            <AvailabilityCalendar
              unavailable={widgetUnavailable}
              checkIn={draft.checkIn}
              checkOut={draft.checkOut}
              onPick={(ci, co) => setDraft({ checkIn: ci, checkOut: co, propertyId: property.id })}
              months={1}
              minNights={minNightsFor(mode, property.id)}
              maxNights={property.maxNights}
            />
          )}
        </div>
      )}

      {mode === "room" && openRooms && (
        <div className="mt-3 space-y-2.5 rounded-xl border border-border bg-cream/60 p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-bark">Select rooms ({roomCount} of {property.bedrooms})</p>
            <span className="text-[11px] text-muted-foreground">2 adults included/room</span>
          </div>
          {property.roomTypes.map((rt) => {
            const qty = activeSelections.find((s) => s.roomTypeId === rt.id)?.quantity ?? 0;
            const hasDates = Boolean(draft.checkIn && draft.checkOut);
            const maxCat = hasDates ? (rangeRemaining.byType[rt.id] ?? 0) : rt.count;
            const canAdd = qty < maxCat && (!hasDates || roomCount < rangeRemaining.total);
            const canSub = qty > 0 && roomCount > 1;
            const rate = getDynamicRoomRate(property.id, rt.id, pricingConfig);

            return (
              <div key={rt.id} className="flex items-center justify-between gap-2 rounded-lg border border-border/80 bg-card px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-bark">{rt.label}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatINR(rate)}/night · {maxCat} {hasDates ? "open" : "available"}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateRoomQty(rt.id, -1)}
                    disabled={!canSub}
                    className="h-7 w-7 rounded-full border border-border text-sm font-semibold text-bark transition hover:bg-sand disabled:opacity-30"
                    aria-label={`Remove ${rt.label}`}
                  >
                    −
                  </button>
                  <span className="w-4 text-center text-xs font-bold tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => updateRoomQty(rt.id, 1)}
                    disabled={!canAdd}
                    className="h-7 w-7 rounded-full border border-border text-sm font-semibold text-bark transition hover:bg-sand disabled:opacity-30"
                    aria-label={`Add ${rt.label}`}
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {openGuests && (
        <div className="mt-3 flex items-center justify-between rounded-xl border border-border bg-cream/60 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-bark">Adults</p>
            <p className="text-xs text-muted-foreground">
              {mode === "room"
                ? `Max ${maxGuests} adults (${roomCount} room${roomCount > 1 ? "s" : ""})`
                : `Starts from ${getDynamicVillaIncludedGuests(property.id, pricingConfig)} adults (Max ${maxGuests})`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDraft({ guests: Math.max(1, draft.guests - 1) })}
              className="h-9 w-9 rounded-full border border-border text-lg font-semibold text-bark transition hover:bg-sand disabled:opacity-30"
              disabled={draft.guests <= 1}
              aria-label="Remove adult"
            >
              −
            </button>
            <span className="w-6 text-center font-semibold">{draft.guests}</span>
            <button
              onClick={() => setDraft({ guests: Math.min(maxGuests, draft.guests + 1) })}
              className="h-9 w-9 rounded-full border border-border text-lg font-semibold text-bark transition hover:bg-sand disabled:opacity-30"
              disabled={draft.guests >= maxGuests}
              aria-label="Add adult"
            >
              +
            </button>
          </div>
        </div>
      )}

      {quote && (
        <div className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between text-cocoa">
            <span>
              {formatINR(quote.nightRate)} × {quote.nights} night{quote.nights > 1 ? "s" : ""}
            </span>
            <span>{formatINR(quote.baseAmount)}</span>
          </div>
          {quote.extraGuestFee > 0 && (
            <div className="flex justify-between text-cocoa">
              <span>
                {mode === "room"
                  ? "Extra bed"
                  : `Extra adults beyond ${getDynamicVillaIncludedGuests(property.id, pricingConfig)} (${formatINR(getDynamicExtraGuestFee(property.id, pricingConfig))}/adult)`} × {quote.nights}n
              </span>
              <span>{formatINR(quote.extraGuestFee)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-border pt-2 font-bold text-bark">
            <span>Total</span>
            <span>{formatINR(quote.totalAmount)}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {mode === "room" ? `${formatRoomsListText(activeSelections, property.id)} · ` : ""}Breakfast included · all prices final — no extra taxes.
          </p>
        </div>
      )}

      <button
        onClick={() => {
          setDraft({ propertyId: property.id });
          setView("booking");
        }}
        className="mt-4 w-full rounded-xl bg-ember py-3.5 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark active:scale-[0.99]"
      >
        {draft.checkIn && draft.checkOut ? `Continue to book ${property.shortName}` : "Check availability"}
      </button>
      <p className="mt-3 text-center text-xs text-muted-foreground">
        You won&apos;t be charged yet · Best rate guaranteed
      </p>
    </div>
  );
}
