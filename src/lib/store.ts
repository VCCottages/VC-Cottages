"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ViewName = "home" | "cottage" | "gallery" | "booking" | "about" | "policies" | "admin" | "config" | "reviews";
export type DraftMode = "room" | "villa";
export type PropertyId = "ooty-royal-misty" | "vc-royal-blossom";

type BookingDraft = {
  propertyId: PropertyId;
  mode: DraftMode;
  roomTypeId: string; // bedroom rate card — see ROOM_TYPES in lib/cottage
  checkIn: string | null;
  checkOut: string | null;
  guests: number;
};

type StoreState = {
  view: ViewName;
  setView: (v: ViewName) => void;
  selectedPropertyId: PropertyId;
  setSelectedProperty: (id: PropertyId) => void;
  draft: BookingDraft;
  setDraft: (d: Partial<BookingDraft>) => void;
  resetDraft: () => void;
  lightboxIndex: number | null;
  openLightbox: (i: number) => void;
  closeLightbox: () => void;
  lightboxPhotos: { url: string; caption: string }[];
  setLightboxPhotos: (p: { url: string; caption: string }[]) => void;
};

const VALID: ViewName[] = ["home", "cottage", "gallery", "booking", "about", "policies", "admin", "config", "reviews"];

function viewFromHash(): ViewName {
  if (typeof window === "undefined") return "home";
  const h = window.location.hash.replace("#", "") as ViewName;
  return VALID.includes(h) ? h : "home";
}

export const useStore = create<StoreState>()(
  persist(
    (set) => ({
      view: "home",
      setView: (v) => {
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", `#${v}`);
          window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
        }
        set({ view: v });
      },
      selectedPropertyId: "ooty-royal-misty",
      setSelectedProperty: (id) =>
        set((s) => ({
          selectedPropertyId: id,
          draft: {
            ...s.draft,
            propertyId: id,
            roomTypeId: id === "vc-royal-blossom" ? "rb-gf-bedroom" : "gf-bedroom",
          },
        })),
      draft: {
        propertyId: "ooty-royal-misty",
        mode: "villa" as DraftMode,
        roomTypeId: "gf-bedroom",
        checkIn: null,
        checkOut: null,
        guests: 2,
      },
      setDraft: (d) => set((s) => ({ draft: { ...s.draft, ...d } })),
      resetDraft: () =>
        set((s) => ({
          draft: {
            propertyId: s.selectedPropertyId,
            mode: "villa" as DraftMode,
            roomTypeId: s.selectedPropertyId === "vc-royal-blossom" ? "rb-gf-bedroom" : "gf-bedroom",
            checkIn: null,
            checkOut: null,
            guests: 2,
          },
        })),
      lightboxIndex: null,
      openLightbox: (i) => set({ lightboxIndex: i }),
      closeLightbox: () => set({ lightboxIndex: null }),
      lightboxPhotos: [],
      setLightboxPhotos: (p) => set({ lightboxPhotos: p }),
    }),
    {
      name: "vc_cottages_booking_store",
      partialize: (state) => ({
        selectedPropertyId: state.selectedPropertyId,
        draft: state.draft,
      }),
    }
  )
);
