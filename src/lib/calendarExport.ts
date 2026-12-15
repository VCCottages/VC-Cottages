import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  allRoomsForProperty,
  allocateBookingsToPhysicalRooms,
  eachNight,
  extractExplicitRoomIds,
  getProperty,
  parseBookingRoomAllocations,
  type PropertyId,
} from "@/lib/cottage";
import { generateIcalFeed } from "@/lib/icalEngine";

function matchesRoomType(
  bookingRoomType: string | null,
  roomTypeId: string,
  roomTypeLabel: string
): boolean {
  if (!bookingRoomType) return false;
  const normalized = bookingRoomType.trim().toLowerCase();
  return (
    normalized === roomTypeId.toLowerCase() ||
    normalized === roomTypeLabel.toLowerCase() ||
    normalized.includes(roomTypeLabel.toLowerCase())
  );
}

function resolveBookingPropertyId(b: {
  propertyId?: string | null;
  roomType?: string | null;
  confirmationCode?: string | null;
}): PropertyId {
  if (b.propertyId === "vc-royal-blossom" || b.propertyId === "ooty-royal-misty") {
    return b.propertyId;
  }
  const isBlossom =
    b.roomType?.includes("Royal Blossom") || b.confirmationCode?.includes("-RB-");
  return isBlossom ? "vc-royal-blossom" : "ooty-royal-misty";
}

/**
 * Shared RFC 5545 iCalendar response builder for Entire Villa, Room-Unit, and Room-Category OTA feeds.
 *
 * Cross-blocking rules enforced across all feeds:
 * 1. Entire Villa feed (default, no roomId/roomType):
 *    - Blocked by ANY Entire Villa booking, ANY Individual Room booking (1+ rooms), and BlockedDates.
 * 2. Individual Room Unit feed (?roomId=gf-1, etc.):
 *    - Blocked by ANY Entire Villa booking, BlockedDates, any Room booking assigned to that room unit,
 *      or nights where all property bedrooms are sold out.
 * 3. Room Category feed (?roomType=gf-bedroom, etc.):
 *    - Blocked by ANY Entire Villa booking, BlockedDates, or nights where category inventory is sold out
 *      (or >= 1 unit booked when ?strict=1 / ?blockOnAny=1 is passed).
 */
export async function buildPropertyCalendarResponse(
  req: NextRequest,
  propertyId: PropertyId,
  isHead: boolean = false,
  overrides?: { roomId?: string | null; roomType?: string | null }
): Promise<NextResponse> {
  try {
    const property = getProperty(propertyId);
    const allRooms = allRoomsForProperty(propertyId);

    const roomIdParam =
      (overrides?.roomId !== undefined ? overrides.roomId : null) ??
      req.nextUrl.searchParams.get("roomId")?.trim() ??
      null;
    const requestedRoom = roomIdParam
      ? allRooms.find((r) => r.id.toLowerCase() === roomIdParam.toLowerCase()) ?? null
      : null;

    const roomTypeParam = !requestedRoom
      ? (overrides?.roomType !== undefined ? overrides.roomType : null) ??
        req.nextUrl.searchParams.get("roomType")?.trim() ??
        null
      : null;
    const requestedRoomType = roomTypeParam
      ? property.roomTypes.find(
          (rt) =>
            rt.id.toLowerCase() === roomTypeParam.toLowerCase() ||
            rt.label.toLowerCase() === roomTypeParam.toLowerCase()
        ) ?? null
      : null;

    const strictMode =
      req.nextUrl.searchParams.get("strict") === "1" ||
      req.nextUrl.searchParams.get("blockOnAny") === "1";

    const targetPlatform = req.nextUrl.searchParams.get("target")?.trim().toUpperCase() || null;

    const downloadFilename = requestedRoom
      ? `${propertyId}-${requestedRoom.id}.ics`
      : requestedRoomType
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

    const [allConfirmedBookings, blockedDates] = await Promise.all([
      db.booking.findMany({
        where: {
          status: "CONFIRMED",
        },
        select: {
          id: true,
          confirmationCode: true,
          propertyId: true,
          mode: true,
          roomType: true,
          guestName: true,
          source: true,
          specialRequests: true,
          checkIn: true,
          checkOut: true,
          nights: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      db.blockedDate.findMany({
        where: { propertyId: { in: ["all", propertyId] } },
        select: {
          date: true,
          reason: true,
        },
      }),
    ]);

    const bookings = allConfirmedBookings.filter(
      (b) => resolveBookingPropertyId(b) === propertyId
    );

    // 1. Entire Villa feed — ANY VILLA booking OR ANY ROOM booking blocks the villa
    if (!requestedRoom && !requestedRoomType) {
      const villaFeedBookings = targetPlatform
        ? bookings.filter(
            (b) =>
              !(
                (b.source || "").toUpperCase() === targetPlatform &&
                (b.mode || "").toUpperCase() === "VILLA"
              )
          )
        : bookings;

      const icsContent = generateIcalFeed({
        propertyName: property.name,
        propertyId,
        feedKind: "VILLA",
        bookings: villaFeedBookings,
        blockedDates,
      });
      return new NextResponse(icsContent, { status: 200, headers });
    }

    const villaBookings = bookings.filter(
      (b) => (b.mode || "").toUpperCase() === "VILLA"
    );
    const roomBookings = bookings.filter(
      (b) => (b.mode || "").toUpperCase() === "ROOM"
    );

    const villaBookedNights = new Set<string>();
    for (const vb of villaBookings) {
      for (const night of eachNight(vb.checkIn, vb.checkOut)) {
        villaBookedNights.add(night);
      }
    }

    const totalRoomsSold = new Map<string, number>();
    for (const b of roomBookings) {
      const alloc = parseBookingRoomAllocations(b.roomType, propertyId);
      for (const night of eachNight(b.checkIn, b.checkOut)) {
        totalRoomsSold.set(night, (totalRoomsSold.get(night) ?? 0) + alloc.totalRooms);
      }
    }

    const existingBlockedSet = new Set(blockedDates.map((d) => d.date));

    // 2. Physical Room Unit feed (?roomId=gf-1, etc.)
    if (requestedRoom) {
      const { byRoomId } = allocateBookingsToPhysicalRooms(roomBookings, propertyId);
      const unitAssigned = byRoomId[requestedRoom.id] ?? [];

      const filteredUnitAssigned = targetPlatform
        ? unitAssigned.filter((b) => {
            if ((b.source || "").toUpperCase() !== targetPlatform) return true;
            const { hardRoomIds } = extractExplicitRoomIds(
              b.roomType,
              b.specialRequests,
              propertyId
            );
            return !hardRoomIds.includes(requestedRoom.id);
          })
        : unitAssigned;

      const unitOccupiedNights = new Set<string>(villaBookedNights);
      for (const b of filteredUnitAssigned) {
        for (const night of eachNight(b.checkIn, b.checkOut)) {
          unitOccupiedNights.add(night);
        }
      }

      const unitBlockedDates = [...blockedDates];
      for (const [night, totalCount] of totalRoomsSold.entries()) {
        if (unitOccupiedNights.has(night) || existingBlockedSet.has(night)) continue;
        if (totalCount >= property.bedrooms) {
          unitBlockedDates.push({
            date: night,
            reason: `All ${property.bedrooms} bedrooms booked at ${property.shortName}`,
          });
        }
      }

      const unitLabel = requestedRoom.bed
        ? `${requestedRoom.label} (${requestedRoom.bed})`
        : requestedRoom.label;

      const icsContent = generateIcalFeed({
        propertyName: `${property.name} - ${unitLabel}`,
        propertyId: `${propertyId}-${requestedRoom.id}`,
        feedKind: "ROOM",
        bookings: [...villaBookings, ...filteredUnitAssigned],
        blockedDates: unitBlockedDates,
      });

      return new NextResponse(icsContent, { status: 200, headers });
    }

    // 3. Room Category feed (?roomType=gf-bedroom, etc.)
    const categorySold = new Map<string, number>();
    for (const b of roomBookings) {
      const alloc = parseBookingRoomAllocations(b.roomType, propertyId);
      const parsedCatQty = alloc.countsByRoomTypeId[requestedRoomType!.id] ?? 0;
      const fallbackMatch =
        Object.keys(alloc.countsByRoomTypeId).length === 0 &&
        matchesRoomType(b.roomType, requestedRoomType!.id, requestedRoomType!.label)
          ? alloc.totalRooms
          : 0;
      const categoryQty = parsedCatQty + fallbackMatch;

      if (categoryQty > 0) {
        for (const night of eachNight(b.checkIn, b.checkOut)) {
          categorySold.set(night, (categorySold.get(night) ?? 0) + categoryQty);
        }
      }
    }

    const roomBlockedDates = [...blockedDates];
    const candidateNights = new Set([
      ...categorySold.keys(),
      ...totalRoomsSold.keys(),
    ]);
    const categoryThreshold = strictMode ? 1 : requestedRoomType!.count;

    for (const night of candidateNights) {
      if (villaBookedNights.has(night) || existingBlockedSet.has(night)) continue;
      const catCount = categorySold.get(night) ?? 0;
      const totalCount = totalRoomsSold.get(night) ?? 0;
      if (catCount >= categoryThreshold || totalCount >= property.bedrooms) {
        roomBlockedDates.push({
          date: night,
          reason:
            strictMode && catCount >= 1 && catCount < requestedRoomType!.count
              ? `${requestedRoomType!.label} unit booked on VC Cottages`
              : `All ${requestedRoomType!.label} rooms booked`,
        });
      }
    }

    const icsContent = generateIcalFeed({
      propertyName: `${property.name} - ${requestedRoomType!.label}`,
      propertyId: `${propertyId}-${requestedRoomType!.id}`,
      feedKind: "ROOM",
      bookings: villaBookings,
      blockedDates: roomBlockedDates,
    });

    return new NextResponse(icsContent, { status: 200, headers });
  } catch (error) {
    console.error("Error generating iCal feed:", error);
    return new NextResponse("Error generating calendar feed", { status: 500 });
  }
}
