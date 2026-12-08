import type { PropertyId } from "./cottage";
import type { AdminBooking } from "@/types/admin";

export const OTA_SOURCE_SET = new Set([
  "AIRBNB",
  "BOOKING_COM",
  "AGODA",
  "MAKEMYTRIP",
  "MMT",
  "VRBO",
  "OTHER",
]);

export function resolveBookingProperty(b: Pick<AdminBooking, "propertyId" | "confirmationCode" | "roomType" | "specialRequests">): {
  id: PropertyId;
  name: string;
  badge: string;
  isBlossom: boolean;
} {
  if (b.propertyId === "vc-royal-blossom" || b.propertyId === "ooty-royal-misty") {
    const isBlossom = b.propertyId === "vc-royal-blossom";
    return {
      id: b.propertyId,
      name: isBlossom ? "VC Royal Blossom Villa" : "VC Royal Misty Retreat",
      badge: isBlossom ? "Royal Blossom" : "Royal Misty",
      isBlossom,
    };
  }
  const isBlossom =
    b.confirmationCode.startsWith("VC-RB-") ||
    (b.roomType?.toLowerCase().includes("royal blossom") ?? false) ||
    (b.specialRequests?.toLowerCase().includes("royal blossom") ?? false);

  return {
    id: isBlossom ? "vc-royal-blossom" : "ooty-royal-misty",
    name: isBlossom ? "VC Royal Blossom Villa" : "VC Royal Misty Retreat",
    badge: isBlossom ? "Royal Blossom" : "Royal Misty",
    isBlossom,
  };
}

export function isOtaBooking(b: Pick<AdminBooking, "source" | "channelFeedId">): boolean {
  if (b.channelFeedId) return true;
  const src = (b.source || "DIRECT").toUpperCase();
  return OTA_SOURCE_SET.has(src);
}

export function formatWhatsAppNumber(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.length < 8) return null;
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith("0") && digits.length === 11) return `91${digits.slice(1)}`;
  return digits;
}

export function escapeCsvCell(val: unknown): string {
  const raw = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export interface OtaExtranetPortal {
  id: "AIRBNB" | "BOOKING_COM" | "MAKEMYTRIP" | "AGODA" | "VRBO";
  name: string;
  shortName: string;
  portalName: string;
  reservationsUrl: string;
  calendarUrl?: string;
  colorClass: string;
  description: string;
}

export const OTA_EXTRANETS: OtaExtranetPortal[] = [
  {
    id: "AIRBNB",
    name: "Airbnb",
    shortName: "Airbnb",
    portalName: "Airbnb Hosting",
    reservationsUrl: "https://www.airbnb.com/hosting/reservations",
    calendarUrl: "https://www.airbnb.com/hosting/calendar",
    colorClass: "bg-[#FF5A5F]/15 text-[#FF5A5F] border-[#FF5A5F]/30",
    description: "Manage reservations, cancellations, guest messages, and Airbnb calendar sync.",
  },
  {
    id: "BOOKING_COM",
    name: "Booking.com",
    shortName: "Booking.com",
    portalName: "Booking.com Extranet",
    reservationsUrl: "https://admin.booking.com/",
    colorClass: "bg-[#003580]/15 text-[#006CE4] border-[#006CE4]/30 dark:text-[#38bdf8]",
    description: "Open Booking.com Extranet to inspect guest stays, no-shows, or cancellations.",
  },
  {
    id: "MAKEMYTRIP",
    name: "MakeMyTrip / Goibibo",
    shortName: "MMT",
    portalName: "InGo-MMT Extranet",
    reservationsUrl: "https://in.goibibo.com/",
    colorClass: "bg-rose-500/15 text-rose-600 border-rose-500/30 dark:text-rose-400",
    description: "Access MakeMyTrip & Goibibo Connect Extranet for bookings, vouchers, and rates.",
  },
  {
    id: "AGODA",
    name: "Agoda",
    shortName: "Agoda",
    portalName: "Agoda YCS Extranet",
    reservationsUrl: "https://ycs.agoda.com/",
    colorClass: "bg-cyan-500/15 text-cyan-600 border-cyan-500/30 dark:text-cyan-400",
    description: "Launch Agoda Yield Control System (YCS) for room allotment and reservations.",
  },
  {
    id: "VRBO",
    name: "Vrbo",
    shortName: "Vrbo",
    portalName: "Vrbo Owner Dashboard",
    reservationsUrl: "https://www.vrbo.com/",
    colorClass: "bg-blue-600/15 text-blue-600 border-blue-600/30 dark:text-blue-400",
    description: "Open Vrbo / Expedia Vacation Rental Dashboard for entire-villa bookings.",
  },
];

export function getOtaExtranet(source?: string | null): OtaExtranetPortal | null {
  const s = (source || "").toUpperCase();
  if (!s || s === "DIRECT" || s === "WALK_IN" || s === "PHONE" || s === "WHATSAPP" || s === "OFFLINE") {
    return null;
  }
  if (s.includes("AIRBNB")) return OTA_EXTRANETS[0];
  if (s.includes("BOOKING")) return OTA_EXTRANETS[1];
  if (s === "MAKEMYTRIP" || s === "MMT" || s.includes("GOIBIBO")) return OTA_EXTRANETS[2];
  if (s.includes("AGODA")) return OTA_EXTRANETS[3];
  if (s.includes("VRBO")) return OTA_EXTRANETS[4];
  return null;
}

export function openExtranetPortal(
  url: string,
  mode: "window" | "tab" = "window"
): boolean {
  if (typeof window === "undefined") return false;
  if (mode === "tab") {
    window.open(url, "_blank", "noopener,noreferrer");
    return true;
  }
  const win = window.open(
    url,
    "vc_ota_extranet_desk",
    "popup=yes,width=1200,height=820,left=100,top=60"
  );
  if (!win) {
    window.open(url, "_blank", "noopener,noreferrer");
    return false;
  }
  win.focus();
  return true;
}

export interface CustomExtranetLink {
  id: string;
  label: string;
  platform: string;
  url: string;
}

export const CUSTOM_EXTRANETS_STORAGE_KEY = "vc-host-custom-extranets";
