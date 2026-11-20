"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { BedDouble, Home, ImageIcon, Camera, Building2 } from "lucide-react";
import { useStore } from "@/lib/store";
import {
  PROPERTIES, getProperty, type PropertyId,
  PHOTOS_MISTY, PHOTOS_BLOSSOM,
  ROOM_PHOTOS_MISTY, ROOM_PHOTOS_BLOSSOM,
  GUEST_MOMENTS_MISTY, GUEST_MOMENTS_BLOSSOM,
  FLOORS_MISTY, FLOORS_BLOSSOM,
  formatINR,
} from "@/lib/cottage";
import { getDynamicRoomRate } from "@/lib/pricingEngine";
import { cn } from "@/lib/utils";
import VisitorPhotoUploader from "@/components/cottage/VisitorPhotoUploader";

// ── Albums: Rooms (floor-wise), Villa (the whole house) & Guest Moments (visitor uploads) ──
const ALBUMS = ["Rooms", "Villa", "Guest Moments"] as const;
type Album = (typeof ALBUMS)[number];

const VILLA_CATS = ["All", "Exterior", "Living", "Bedrooms", "Bathrooms", "Dining", "Views & Outdoor"] as const;

export default function GalleryView() {
  const { openLightbox, setLightboxPhotos, selectedPropertyId, setSelectedProperty, pricingConfig } = useStore();
  const [propertyFilter, setPropertyFilter] = useState<"all" | PropertyId>(selectedPropertyId || "all");
  const [album, setAlbum] = useState<Album>("Villa");
  const [cat, setCat] = useState<string>("All");
  const [guestUploads, setGuestUploads] = useState<{ url: string; caption: string }[]>([]);
  const [hostPropertyImages, setHostPropertyImages] = useState<{
    id: string;
    propertyId: string;
    url: string;
    caption: string;
    category: string;
    roomGroup?: string | null;
  }[]>([]);

  // Keep filter synced with store if changed externally
  useEffect(() => {
    if (selectedPropertyId) {
      setPropertyFilter(selectedPropertyId);
    }
  }, [selectedPropertyId]);

  const fetchHostPropertyImages = useCallback(async () => {
    try {
      const res = await fetch("/api/property-images");
      if (res.ok) {
        const data = await res.json();
        setHostPropertyImages(data.images || []);
      }
    } catch {}
  }, []);

  const activePhotos = useMemo(() => {
    const base = propertyFilter === "all" ? [...PHOTOS_MISTY, ...PHOTOS_BLOSSOM] : getProperty(propertyFilter).photos;
    const dynamicItems = hostPropertyImages
      .filter((img) => propertyFilter === "all" || img.propertyId === propertyFilter || img.propertyId === "all")
      .map((img) => ({
        url: img.url,
        caption: img.caption,
        category: (VILLA_CATS.includes(img.category as any) ? img.category : "Exterior") as any,
      }));
    const seen = new Set<string>();
    const combined: typeof base = [];
    for (const item of [...dynamicItems, ...base]) {
      if (item.url && !seen.has(item.url)) {
        seen.add(item.url);
        combined.push(item);
      }
    }
    return combined;
  }, [propertyFilter, hostPropertyImages]);

  const activeRoomPhotos = useMemo(() => {
    const base = propertyFilter === "all" ? [...ROOM_PHOTOS_MISTY, ...ROOM_PHOTOS_BLOSSOM] : getProperty(propertyFilter).roomPhotos;
    const dynamicRoomItems = hostPropertyImages
      .filter(
        (img) =>
          (propertyFilter === "all" || img.propertyId === propertyFilter || img.propertyId === "all") &&
          (img.roomGroup || img.category === "Bedrooms" || img.category === "Bathrooms")
      )
      .map((img) => ({
        url: img.url,
        caption: img.caption,
        group: (img.roomGroup === "First Floor Rooms" || img.roomGroup === "Master Suite" ? img.roomGroup : "Ground Floor Rooms") as any,
      }));
    const seen = new Set<string>();
    const combined: typeof base = [];
    for (const item of [...dynamicRoomItems, ...base]) {
      if (item.url && !seen.has(item.url)) {
        seen.add(item.url);
        combined.push(item);
      }
    }
    return combined;
  }, [propertyFilter, hostPropertyImages]);

  const activeGuestMoments = useMemo(() => {
    if (propertyFilter === "all") return [...GUEST_MOMENTS_MISTY, ...GUEST_MOMENTS_BLOSSOM];
    return getProperty(propertyFilter).guestMoments;
  }, [propertyFilter]);

  const activeFloors = useMemo(() => {
    if (propertyFilter === "vc-royal-blossom") return FLOORS_BLOSSOM;
    if (propertyFilter === "ooty-royal-misty") return FLOORS_MISTY;
    return [...FLOORS_MISTY, ...FLOORS_BLOSSOM];
  }, [propertyFilter]);

  const fetchGuestUploads = useCallback(async () => {
    try {
      const res = await fetch("/api/upload");
      if (res.ok) {
        const data = await res.json();
        const items = (data.uploads || []).map((u: any) => ({
          url: u.url,
          caption: u.caption
            ? `${u.caption}${u.guestName ? ` — Shared by ${u.guestName}` : ""}`
            : u.guestName
              ? `Shared by ${u.guestName}`
              : "Guest photo from VC Cottages",
        }));
        setGuestUploads(items);
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchGuestUploads();
    fetchHostPropertyImages();
  }, [fetchGuestUploads, fetchHostPropertyImages]);

  const list = useMemo<{ url: string; caption: string }[]>(() => {
    if (album === "Guest Moments") {
      return [...activeGuestMoments, ...guestUploads];
    }
    if (album === "Rooms") {
      return cat === "All Rooms" ? activeRoomPhotos : activeRoomPhotos.filter((p) => p.group === cat);
    }
    return cat === "All" ? activePhotos : activePhotos.filter((p) => p.category === cat);
  }, [album, cat, activePhotos, activeRoomPhotos, activeGuestMoments, guestUploads]);

  useEffect(() => {
    setLightboxPhotos(list.map((p) => ({ url: p.url, caption: p.caption })));
  }, [list, setLightboxPhotos]);

  const switchAlbum = (a: Album) => {
    setAlbum(a);
    setCat(a === "Villa" ? "All" : a === "Rooms" ? "All Rooms" : "All Moments");
  };

  const roomGroups = useMemo(() => {
    return Array.from(new Set(activeRoomPhotos.map((p) => p.group)));
  }, [activeRoomPhotos]);

  // only show chips that actually have photos
  const subCats: string[] =
    album === "Villa"
      ? VILLA_CATS.filter((c) => c === "All" || activePhotos.some((p) => p.category === c))
      : album === "Rooms"
        ? ["All Rooms", ...roomGroups]
        : [];

  const totalCount =
    album === "Villa"
      ? activePhotos.length
      : album === "Rooms"
        ? activeRoomPhotos.length
        : activeGuestMoments.length + guestUploads.length;

  return (
    <div className="anim-fade-up mx-auto max-w-6xl px-3 sm:px-6 py-8 sm:py-12 w-full max-w-full min-w-0 overflow-x-hidden">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember">Gallery</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-bark sm:text-4xl">
        Every corner of our Hilltop Sanctuaries
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-cocoa sm:text-base">
        Explore room by room across Ooty Royal Misty Retreat and VC Royal Blossom Villa, or see
        panoramic property vistas and memories shared by our guests. Tap any photo to open the full-screen viewer.
      </p>

      {/* Property Switcher Filter */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setPropertyFilter("all");
            setCat(album === "Villa" ? "All" : album === "Rooms" ? "All Rooms" : "All Moments");
          }}
          className={cn(
            "rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm",
            propertyFilter === "all"
              ? "bg-bark text-cream shadow-sm"
              : "border border-border bg-card text-cocoa hover:bg-sand"
          )}
        >
          All VC Cottages
        </button>
        {PROPERTIES.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setPropertyFilter(p.id);
              setSelectedProperty(p.id);
              setCat(album === "Villa" ? "All" : album === "Rooms" ? "All Rooms" : "All Moments");
            }}
            className={cn(
              "rounded-full px-4 py-2 text-xs font-semibold transition sm:text-sm",
              propertyFilter === p.id
                ? "bg-ember text-cream shadow-sm"
                : "border border-border bg-card text-cocoa hover:bg-sand"
            )}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Album switch — Rooms | Villa | Guest Moments */}
      <div className="mt-7 flex max-w-full items-center overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        <div className="inline-flex shrink-0 rounded-full border border-border bg-card p-1 shadow-sm">
          {ALBUMS.map((a) => {
            const Icon = a === "Rooms" ? BedDouble : a === "Villa" ? Home : Camera;
            const active = album === a;
            const count =
              a === "Rooms"
                ? activeRoomPhotos.length
                : a === "Villa"
                  ? activePhotos.length
                  : activeGuestMoments.length + guestUploads.length;
            return (
              <button
                key={a}
                onClick={() => switchAlbum(a)}
                aria-pressed={active}
                className={cn(
                  "flex min-h-[40px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition sm:min-h-[44px] sm:gap-2 sm:px-6 sm:py-2 sm:text-sm",
                  active ? "bg-bark text-cream shadow-sm" : "text-cocoa hover:bg-sand"
                )}
              >
                <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>
                  {a === "Guest Moments" ? (
                    <>
                      <span className="hidden sm:inline">Guest </span>Moments
                    </>
                  ) : (
                    a
                  )}
                </span>
                <span className={cn("text-[11px] sm:text-xs", active ? "opacity-75" : "opacity-55")}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-category chips — same style for both albums */}
      <div className="nice-scroll mt-4 flex gap-2 overflow-x-auto pb-2">
        {subCats.map((c) => {
          const count =
            c === "All" || c === "All Rooms"
              ? totalCount
              : album === "Villa"
                ? activePhotos.filter((p) => p.category === c).length
                : activeRoomPhotos.filter((p) => p.group === c).length;
          return (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition",
                cat === c
                  ? "bg-bark text-cream"
                  : "border border-border bg-card text-cocoa hover:bg-sand"
              )}
            >
              {c}
              <span className="ml-1.5 text-xs opacity-60">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Floor & rate hint — rooms album only, mirrors the booking floor picker */}
      {album === "Rooms" && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeFloors.map((f, idx) => {
            const propId = (propertyFilter === "all" ? selectedPropertyId : propertyFilter) as PropertyId;
            const from = Math.min(...f.rooms.map((r) => getDynamicRoomRate(propId, r.roomTypeId, pricingConfig)));
            const names = Array.from(new Set(f.rooms.map((r) => r.label))).join(" · ");
            return (
              <span
                key={`${f.id}-${idx}`}
                className="rounded-full bg-sand px-3 py-1.5 text-xs font-medium text-cocoa"
              >
                <span className="font-semibold text-bark">{f.label}</span>
                {' · '}{names}{' · from '}{formatINR(from)}/night
              </span>
            );
          })}
          <span className="text-xs text-cocoa/70">
            Complimentary breakfast included with every room.
          </span>
        </div>
      )}

      {/* Guest moments hint & share shortcut */}
      {album === "Guest Moments" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sand/60 px-4 py-3 text-xs text-cocoa">
          <p className="flex items-center gap-2">
            <Camera className="h-4 w-4 text-ember" />
            <span>Memories and scenic captures shared by guests staying at VC Cottages.</span>
          </p>
          <a
            href="#share-memory"
            className="font-semibold text-ember hover:underline"
          >
            Have a photo from your stay? Share it below ↓
          </a>
        </div>
      )}

      {list.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <ImageIcon className="h-8 w-8 text-cocoa/40" />
          <p className="mt-3 text-sm font-medium text-cocoa">
            {album === "Guest Moments" ? "No guest photos yet" : "Photos coming soon"}
          </p>
          <p className="mt-1 text-xs text-cocoa/70">
            {album === "Guest Moments"
              ? "Share your favourite holiday memory from VC Cottages in the form below!"
              : "Room-wise photos for this category are on their way — check back shortly."}
          </p>
        </div>
      ) : (
        <div className="mt-8 columns-2 gap-4 sm:columns-3 [&>*]:mb-4">
          {list.map((p, i) => (
            <button
              key={p.url}
              onClick={() => openLightbox(i)}
              className="group relative block w-full overflow-hidden rounded-xl shadow-sm"
              aria-label={`Open photo: ${p.caption}`}
            >
              <img
                src={p.url}
                alt={p.caption}
                className="w-full object-cover transition duration-500 group-hover:scale-105"
                loading="lazy"
              />
              <span className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-[#142a1d]/80 to-transparent px-3 pb-2.5 pt-8 text-left text-xs font-medium text-[#faf7ec] opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                {p.caption}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Visitor Photo Upload Section */}
      <section className="mt-16" id="share-memory">
        <VisitorPhotoUploader onUploaded={fetchGuestUploads} />
      </section>
    </div>
  );
}
