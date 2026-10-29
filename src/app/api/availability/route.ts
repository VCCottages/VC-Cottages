import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { toISODate, eachNight } from "@/lib/cottage";

export const dynamic = "force-dynamic";

// GET /api/availability → nights that cannot be booked
export async function GET() {
  try {
    const [blocked, bookings] = await Promise.all([
      db.blockedDate.findMany({ select: { date: true } }),
      db.booking.findMany({
        where: { status: "CONFIRMED", checkOut: { gte: toISODate(new Date()) } },
        select: { checkIn: true, checkOut: true },
      }),
    ]);

    const set = new Set<string>(blocked.map((b) => b.date));
    for (const b of bookings) {
      for (const night of eachNight(b.checkIn, b.checkOut)) {
        set.add(night);
      }
    }

    return NextResponse.json({ unavailable: Array.from(set).sort() });
  } catch (e) {
    console.error("availability error", e);
    return NextResponse.json({ unavailable: [], error: "Failed to load availability" }, { status: 500 });
  }
}
