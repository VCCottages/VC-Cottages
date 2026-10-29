"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { PHOTOS } from "@/lib/cottage";
import { cn } from "@/lib/utils";

const CATEGORIES = ["All", "Exterior", "Living", "Bedrooms", "Bathrooms", "Dining", "Views & Outdoor"] as const;

export default function GalleryView() {
  const { openLightbox, setLightboxPhotos } = useStore();
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("All");

  const filtered = cat === "All" ? PHOTOS : PHOTOS.filter((p) => p.category === cat);

  // only show chips that actually have photos (more categories arrive with photo set 2)
  const activeCats = CATEGORIES.filter(
    (c) => c === "All" || PHOTOS.some((p) => p.category === c)
  );

  useEffect(() => {
    setLightboxPhotos(filtered.map((p) => ({ url: p.url, caption: p.caption })));
  }, [cat, filtered, setLightboxPhotos]);

  return (
    <div className="anim-fade-up mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember">Gallery</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-bark sm:text-4xl">
        Every corner of the Retreat
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-cocoa sm:text-base">
        Real rooms, real light — straight from the property. Tap any photo to open the
        full-screen viewer — use arrow keys or swipe to move through the album.
      </p>

      <div className="nice-scroll mt-7 flex gap-2 overflow-x-auto pb-2">
        {activeCats.map((c) => (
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
            <span className="ml-1.5 text-xs opacity-60">
              {c === "All" ? PHOTOS.length : PHOTOS.filter((p) => p.category === c).length}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-8 columns-2 gap-4 sm:columns-3 [&>*]:mb-4">
        {filtered.map((p, i) => (
          <button
            key={p.url}
            onClick={() => openLightbox(i)}
            className="group relative block w-full overflow-hidden rounded-xl shadow-sm"
            aria-label={`Open photo: ${p.caption}`}
          >
            { }
            <img
              src={p.url}
              alt={p.caption}
              className="w-full object-cover transition duration-500 group-hover:scale-105"
              loading="lazy"
            />
            <span className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-bark/80 to-transparent px-3 pb-2.5 pt-8 text-left text-xs font-medium text-cream opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
              {p.caption}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
