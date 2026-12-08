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
