import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { toISODate, eachNight, todayIST, getProperty, type PropertyId } from "@/lib/cottage";
import { syncChannelFeeds } from "@/lib/channelSync";

export const dynamic = "force-dynamic";

// GET /api/availability?property=ooty-royal-misty|vc-royal-blossom
// Nights that cannot be booked, per mode
export async function GET(req: NextRequest) {
  try {
    const propertyParam = req.nextUrl.searchParams.get("property");
    const propertyId: PropertyId = propertyParam === "vc-royal-blossom" ? "vc-royal-blossom" : "ooty-royal-misty";
    const prop = getProperty(propertyId);
    const roomsTotal = prop.bedrooms;

    // Auto-sync any active OTA channel feeds that haven't synced in the last 15 minutes
    // Bounded to 3.5s so availability checks remain fast even if an external OTA is slow.
    await Promise.race([
      syncChannelFeeds({ onlyIfStaleMinutes: 15 }).catch((err) =>
        console.error("Background channel sync error:", err)
      ),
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
          checkOut: { gte: todayIST() },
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
    const roomNights = new Map<string, number>(); // date → bedrooms sold

    for (const b of propBookings) {
      for (const night of eachNight(b.checkIn, b.checkOut)) {
        if (b.mode === "ROOM") {
          roomNights.set(night, (roomNights.get(night) ?? 0) + 1);
        }
      }
    }

    // villa nights occupy all bedrooms for this property
    const villaBookedNights = new Set<string>();
    for (const b of propBookings) {
      if (b.mode === "VILLA") {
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

    return NextResponse.json({
      property: propertyId,
      roomUnavailable: Array.from(roomUnavailable).sort(),
      villaUnavailable: Array.from(villaUnavailable).sort(),
    });
  } catch (e) {
    console.error("availability error", e);
    return NextResponse.json(
      { roomUnavailable: [], villaUnavailable: [], error: "Failed to load availability" },
      { status: 500 }
    );
  }
}
