import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { toISODate, eachNight, ROOMS_TOTAL } from "@/lib/cottage";

export const dynamic = "force-dynamic";

// GET /api/availability → nights that cannot be booked, per mode
// - roomUnavailable: fully blocked for individual-bedroom bookings
//    (blocked dates, villa bookings, or all 5 bedrooms already sold that night)
// - villaUnavailable: blocked for entire-villa bookings
//    (blocked dates, villa bookings, or ANY bedroom already sold that night)
export async function GET(req: NextRequest) {
  try {
    const [blocked, bookings] = await Promise.all([
      db.blockedDate.findMany({ select: { date: true } }),
      db.booking.findMany({
        where: { status: "CONFIRMED", checkOut: { gte: toISODate(new Date()) } },
        select: { mode: true, checkIn: true, checkOut: true },
      }),
    ]);

    const blockedSet = new Set(blocked.map((b) => b.date));
    const roomNights = new Map<string, number>(); // date → bedrooms sold

    for (const b of bookings) {
      for (const night of eachNight(b.checkIn, b.checkOut)) {
        if (b.mode === "ROOM") {
          roomNights.set(night, (roomNights.get(night) ?? 0) + 1);
        }
      }
    }
    // villa nights also occupy all bedrooms for cross-mode display
    const villaBookedNights = new Set<string>();
    for (const b of bookings) {
      if (b.mode === "VILLA") {
        for (const night of eachNight(b.checkIn, b.checkOut)) {
          villaBookedNights.add(night);
          roomNights.set(night, ROOMS_TOTAL);
        }
      }
    }

    const roomUnavailable = new Set<string>(blockedSet);
    const villaUnavailable = new Set<string>(blockedSet);
    for (const [date, sold] of roomNights) {
      if (sold >= ROOMS_TOTAL) roomUnavailable.add(date);
      if (sold >= 1) villaUnavailable.add(date);
    }
    for (const date of villaBookedNights) villaUnavailable.add(date);

    return NextResponse.json({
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
