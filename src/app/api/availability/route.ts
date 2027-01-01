import { after, NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  eachNight,
  todayIST,
  getProperty,
  parseBookingRoomAllocations,
  type PropertyId,
} from "@/lib/cottage";
import { syncChannelFeeds } from "@/lib/channelSync";

export const dynamic = "force-dynamic";

// GET /api/availability?property=ooty-royal-misty|vc-royal-blossom
// Nights that cannot be booked, per mode, plus per-night remaining room inventory
export async function GET(req: NextRequest) {
  try {
    const propertyParam = req.nextUrl.searchParams.get("property");
    const propertyId: PropertyId = propertyParam === "vc-royal-blossom" ? "vc-royal-blossom" : "ooty-royal-misty";
    const prop = getProperty(propertyId);
    const roomsTotal = prop.bedrooms;
    const today = todayIST();

    // Auto-sync any active OTA channel feeds for this property that haven't synced in the last 15 minutes.
    // Wait up to 3.5s for fast updates, and keep the promise alive with `after()` so slow feeds still finish saving.
    const syncPromise = syncChannelFeeds({ propertyId, onlyIfStaleMinutes: 15 }).catch((err) =>
      console.error("Background channel sync error:", err)
    );
    after(async () => {
      await syncPromise;
    });
    await Promise.race([
      syncPromise,
      new Promise((resolve) => setTimeout(resolve, 3500)),
    ]);

    const [blocked, bookings] = await Promise.all([
      db.blockedDate.findMany({
        where: { propertyId: { in: ["all", propertyId] } },
        select: { date: true },
      }),
      db.booking.findMany({
        where: {
          status: "CONFIRMED",
          checkOut: { gte: today },
        },
        select: { mode: true, checkIn: true, checkOut: true, roomType: true, confirmationCode: true, propertyId: true },
      }),
    ]);

    // Filter bookings relevant to this property
    const propBookings = bookings.filter((b) => {
      if (b.propertyId) {
        return b.propertyId === propertyId;
      }
      const isBlossom =
        b.roomType?.includes("Royal Blossom") ||
        b.confirmationCode?.includes("-RB-");
      return propertyId === "vc-royal-blossom" ? isBlossom : !isBlossom;
    });

    const blockedSet = new Set(blocked.map((b) => b.date));
    const roomNights = new Map<string, number>(); // date → total bedrooms sold
    const roomTypeNights = new Map<string, Record<string, number>>(); // date → { roomTypeId: count }

    for (const b of propBookings) {
      if (b.mode?.toUpperCase() === "ROOM") {
        const alloc = parseBookingRoomAllocations(b.roomType, propertyId);
        for (const night of eachNight(b.checkIn, b.checkOut)) {
          roomNights.set(night, (roomNights.get(night) ?? 0) + alloc.totalRooms);
          const curTypes = roomTypeNights.get(night) ?? {};
          for (const [rtId, qty] of Object.entries(alloc.countsByRoomTypeId)) {
            curTypes[rtId] = (curTypes[rtId] ?? 0) + qty;
          }
          roomTypeNights.set(night, curTypes);
        }
      }
    }

    // villa nights occupy all bedrooms for this property
    const villaBookedNights = new Set<string>();
    for (const b of propBookings) {
      if (b.mode?.toUpperCase() === "VILLA") {
        for (const night of eachNight(b.checkIn, b.checkOut)) {
          villaBookedNights.add(night);
          roomNights.set(night, roomsTotal);
        }
      }
    }

    const roomUnavailable = new Set<string>(blockedSet);
    const villaUnavailable = new Set<string>(blockedSet);
    for (const [date, sold] of roomNights) {
      if (sold >= roomsTotal) roomUnavailable.add(date);
      if (sold >= 1) villaUnavailable.add(date);
    }
    for (const date of villaBookedNights) villaUnavailable.add(date);

    // Per-night remaining inventory (only emit dates from today onward that have reduced capacity)
    const nightInventory: Record<
      string,
      { remainingTotal: number; remainingByType: Record<string, number> }
    > = {};
    const trackedDates = new Set<string>([
      ...blockedSet,
      ...villaBookedNights,
      ...roomNights.keys(),
    ]);

    for (const date of trackedDates) {
      if (date < today) continue;
      if (blockedSet.has(date) || villaBookedNights.has(date)) {
        const remainingByType: Record<string, number> = {};
        for (const rt of prop.roomTypes) remainingByType[rt.id] = 0;
        nightInventory[date] = { remainingTotal: 0, remainingByType };
      } else {
        const sold = roomNights.get(date) ?? 0;
        const remainingTotal = Math.max(0, roomsTotal - sold);
        const typeCounts = roomTypeNights.get(date) ?? {};
        const remainingByType: Record<string, number> = {};
        for (const rt of prop.roomTypes) {
          const catSold = typeCounts[rt.id] ?? 0;
          remainingByType[rt.id] = Math.max(0, Math.min(rt.count - catSold, remainingTotal));
        }
        nightInventory[date] = { remainingTotal, remainingByType };
      }
    }

    return NextResponse.json({
      property: propertyId,
      roomUnavailable: Array.from(roomUnavailable).sort(),
      villaUnavailable: Array.from(villaUnavailable).sort(),
      nightInventory,
    });
  } catch (e) {
    console.error("availability error", e);
    return NextResponse.json(
      { roomUnavailable: [], villaUnavailable: [], nightInventory: {}, error: "Failed to load availability" },
      { status: 500 }
    );
  }
}
