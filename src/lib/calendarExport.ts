import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  eachNight,
  getProperty,
  parseBookingRoomAllocations,
  type PropertyId,
} from "@/lib/cottage";
import { generateIcalFeed } from "@/lib/icalEngine";

function matchesRoomType(bookingRoomType: string | null, roomTypeId: string, roomTypeLabel: string): boolean {
  if (!bookingRoomType) return false;
  const normalized = bookingRoomType.trim().toLowerCase();
  return (
    normalized === roomTypeId.toLowerCase() ||
    normalized === roomTypeLabel.toLowerCase() ||
    normalized.includes(roomTypeLabel.toLowerCase())
  );
}

/**
 * Shared RFC 5545 iCalendar response builder for Entire Villa and Room-Category OTA feeds.
 * Supports optional ?roomType=<roomTypeId> (e.g. gf-bedroom, ff-balcony) so individual-room
 * listings on Airbnb/Booking.com/Agoda are only blocked when the entire villa is booked or
 * all units of that room category are sold out.
 */
export async function buildPropertyCalendarResponse(
  req: NextRequest,
  propertyId: PropertyId,
  isHead: boolean = false
): Promise<NextResponse> {
  try {
    const property = getProperty(propertyId);
    const roomTypeParam = req.nextUrl.searchParams.get("roomType")?.trim() || null;
    const requestedRoomType = roomTypeParam
      ? property.roomTypes.find(
          (rt) =>
            rt.id.toLowerCase() === roomTypeParam.toLowerCase() ||
            rt.label.toLowerCase() === roomTypeParam.toLowerCase()
        ) ?? null
      : null;

    const downloadFilename = requestedRoomType
      ? `${propertyId}-${requestedRoomType.id}.ics`
      : `${propertyId}.ics`;

    const headers = {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${downloadFilename}"`,
      "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
      Pragma: "no-cache",
    };

    if (isHead) {
      return new NextResponse(null, { status: 200, headers });
    }

    const [bookings, blockedDates] = await Promise.all([
      db.booking.findMany({
        where: {
          status: "CONFIRMED",
          propertyId,
        },
        select: {
          confirmationCode: true,
          mode: true,
          roomType: true,
          guestName: true,
          checkIn: true,
          checkOut: true,
          nights: true,
        },
      }),
      db.blockedDate.findMany({
        where: { propertyId: { in: ["all", propertyId] } },
        select: {
          date: true,
          reason: true,
        },
      }),
    ]);

    if (!requestedRoomType) {
      const icsContent = generateIcalFeed({
        propertyName: property.name,
        propertyId,
        bookings,
        blockedDates,
      });
      return new NextResponse(icsContent, { status: 200, headers });
    }

    // Room-category-specific availability export:
    // 1. Entire Villa bookings always block every room category.
    // 2. Individual room bookings block this room category only on nights where
    //    category capacity (rt.count) or whole-property bedroom count is reached.
    const villaBookings = bookings.filter((b) => b.mode === "VILLA");
    const villaBookedNights = new Set<string>();
    for (const vb of villaBookings) {
      for (const night of eachNight(vb.checkIn, vb.checkOut)) {
        villaBookedNights.add(night);
      }
    }

    const categorySold = new Map<string, number>();
    const totalRoomsSold = new Map<string, number>();
    for (const b of bookings) {
      if (b.mode !== "ROOM") continue;
      const alloc = parseBookingRoomAllocations(b.roomType, propertyId);
      const parsedCatQty = alloc.countsByRoomTypeId[requestedRoomType.id] ?? 0;
      const fallbackMatch =
        Object.keys(alloc.countsByRoomTypeId).length === 0 &&
        matchesRoomType(b.roomType, requestedRoomType.id, requestedRoomType.label)
          ? alloc.totalRooms
          : 0;
      const categoryQty = parsedCatQty + fallbackMatch;

      for (const night of eachNight(b.checkIn, b.checkOut)) {
        totalRoomsSold.set(night, (totalRoomsSold.get(night) ?? 0) + alloc.totalRooms);
        if (categoryQty > 0) {
          categorySold.set(night, (categorySold.get(night) ?? 0) + categoryQty);
        }
      }
    }

    const existingBlockedSet = new Set(blockedDates.map((d) => d.date));
    const roomBlockedDates = [...blockedDates];
    const candidateNights = new Set([
      ...categorySold.keys(),
      ...totalRoomsSold.keys(),
    ]);

    for (const night of candidateNights) {
      if (villaBookedNights.has(night) || existingBlockedSet.has(night)) continue;
      const catCount = categorySold.get(night) ?? 0;
      const totalCount = totalRoomsSold.get(night) ?? 0;
      if (catCount >= requestedRoomType.count || totalCount >= property.bedrooms) {
        roomBlockedDates.push({
          date: night,
          reason: `All ${requestedRoomType.label} rooms booked`,
        });
      }
    }

    const icsContent = generateIcalFeed({
      propertyName: `${property.name} - ${requestedRoomType.label}`,
      propertyId: `${propertyId}-${requestedRoomType.id}`,
      bookings: villaBookings,
      blockedDates: roomBlockedDates,
    });

    return new NextResponse(icsContent, { status: 200, headers });
  } catch (error) {
    console.error("Error generating iCal feed:", error);
    return new NextResponse("Error generating calendar feed", { status: 500 });
  }
}
