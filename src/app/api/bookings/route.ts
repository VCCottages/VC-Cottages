import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  quoteStay, eachNight, nightsBetween, COTTAGE,
  ROOMS_TOTAL, minNightsFor, maxGuestsFor, type BookingMode,
} from "@/lib/cottage";

export const dynamic = "force-dynamic";

// GET /api/bookings → host list
export async function GET() {
  try {
    const bookings = await db.booking.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json({ bookings });
  } catch (e) {
    console.error("bookings GET error", e);
    return NextResponse.json({ bookings: [] }, { status: 500 });
  }
}

// POST /api/bookings → create a booking (server re-validates + re-prices)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mode: BookingMode = body.mode === "ROOM" || body.mode === "room" ? "room" : "villa";
    const checkIn: string = body.checkIn;
    const checkOut: string = body.checkOut;
    const guests: number = Number(body.guests);
    const guestName: string = String(body.guestName ?? "").trim();
    const guestEmail: string = String(body.guestEmail ?? "").trim();
    const guestPhone: string = String(body.guestPhone ?? "").trim();
    const specialRequests: string = String(body.specialRequests ?? "").trim().slice(0, 1000);

    // validations
    if (!/^\d{4}-\d{2}-\d{2}$/.test(checkIn ?? "") || !/^\d{4}-\d{2}-\d{2}$/.test(checkOut ?? "")) {
      return NextResponse.json({ error: "Invalid dates." }, { status: 400 });
    }
    if (!guestName || guestName.length < 2) {
      return NextResponse.json({ error: "Guest name is required." }, { status: 400 });
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(guestEmail)) {
      return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
    }
    if (!/^[+\d][\d\s-]{8,}$/.test(guestPhone)) {
      return NextResponse.json({ error: "Valid phone number is required." }, { status: 400 });
    }
    if (!Number.isInteger(guests) || guests < 1 || guests > maxGuestsFor(mode)) {
      return NextResponse.json(
        { error: `Guests must be 1–${maxGuestsFor(mode)} for this stay type.` },
        { status: 400 }
      );
    }
    const today = new Date().toISOString().slice(0, 10);
    if (checkIn <= today) {
      return NextResponse.json({ error: "Check-in must be a future date." }, { status: 400 });
    }
    const nights = nightsBetween(checkIn, checkOut);
    if (nights < minNightsFor(mode) || nights > COTTAGE.maxNights) {
      return NextResponse.json(
        { error: `Stay must be ${minNightsFor(mode)}–${COTTAGE.maxNights} nights.` },
        { status: 400 }
      );
    }

    // per-night inventory: bedrooms sold per date + villa-booked dates
    const [blocked, bookings] = await Promise.all([
      db.blockedDate.findMany({ select: { date: true } }),
      db.booking.findMany({
        where: { status: "CONFIRMED", checkOut: { gte: checkIn }, checkIn: { lte: checkOut } },
        select: { mode: true, checkIn: true, checkOut: true },
      }),
    ]);

    const blockedSet = new Set(blocked.map((b) => b.date));
    const roomSold = new Map<string, number>();
    let villaTaken = false;

    for (const b of bookings) {
      for (const n of eachNight(b.checkIn, b.checkOut)) {
        if (b.mode === "ROOM") roomSold.set(n, (roomSold.get(n) ?? 0) + 1);
        else villaTaken = true;
      }
    }

    let conflict = false;
    for (const n of eachNight(checkIn, checkOut)) {
      if (blockedSet.has(n)) { conflict = true; break; }
      if (mode === "villa") {
        if (villaTaken || (roomSold.get(n) ?? 0) >= 1) { conflict = true; break; }
      } else {
        if (villaTaken || (roomSold.get(n) ?? 0) >= ROOMS_TOTAL) { conflict = true; break; }
      }
    }
    if (conflict) {
      return NextResponse.json(
        {
          error:
            mode === "villa"
              ? "Some bedrooms on those nights are already booked, so the entire villa isn't available then. Try different dates or book individual bedrooms."
              : "Some of those nights were just booked or blocked. Please choose different dates.",
        },
        { status: 409 }
      );
    }

    // authoritative pricing — never trust client amounts
    const quote = quoteStay(checkIn, checkOut, guests, mode);
    if (!quote) {
      return NextResponse.json({ error: "Could not price this stay." }, { status: 400 });
    }

    const confirmationCode = `ORM-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const booking = await db.booking.create({
      data: {
        confirmationCode,
        mode: mode === "room" ? "ROOM" : "VILLA",
        guestName,
        guestEmail,
        guestPhone,
        checkIn,
        checkOut,
        nights: quote.nights,
        guests,
        baseAmount: quote.baseAmount,
        extraGuestFee: quote.extraGuestFee,
        totalAmount: quote.totalAmount,
        status: "CONFIRMED",
        specialRequests: specialRequests || null,
      },
    });

    return NextResponse.json({
      booking: {
        confirmationCode: booking.confirmationCode,
        mode: booking.mode,
        guestName: booking.guestName,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        guests: booking.guests,
        totalAmount: booking.totalAmount,
        nights: booking.nights,
      },
    });
  } catch (e) {
    console.error("bookings POST error", e);
    return NextResponse.json({ error: "Server error — please try again." }, { status: 500 });
  }
}
