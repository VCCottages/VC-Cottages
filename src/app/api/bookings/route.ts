import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  quoteStay, eachNight, nightsBetween, COTTAGE, todayIST,
  ROOMS_TOTAL, minNightsFor, maxGuestsFor, roomTypeById, type BookingMode,
} from "@/lib/cottage";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { sendBookingConfirmationEmail, sendHostNewBookingAlertEmail } from "@/lib/email";
import { sendPushNotificationToAdmins } from "@/lib/push";

export const dynamic = "force-dynamic";

// GET /api/bookings → host list (guest PII — host only)
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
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
    const paymentPlan: "FULL" | "ADVANCE" = body.paymentPlan === "ADVANCE" ? "ADVANCE" : "FULL";
    const roomTypeId: string | undefined = typeof body.roomTypeId === "string" ? body.roomTypeId : undefined;
    // UPI manual verification — guest pays the cottage UPI ID and types the UTR reference
    const upiRef: string = String(body.upiRef ?? "").trim().toUpperCase().slice(0, 40);
    if (upiRef && !/^[A-Z0-9-]{6,40}$/.test(upiRef)) {
      return NextResponse.json({ error: "That UPI reference number doesn't look right — please copy it from your UPI app." }, { status: 400 });
    }
    const roomType = mode === "room" ? roomTypeById(roomTypeId) : null;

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
    const today = todayIST();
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
        select: { mode: true, roomType: true, checkIn: true, checkOut: true },
      }),
    ]);

    const blockedSet = new Set(blocked.map((b) => b.date));
    const roomSold = new Map<string, number>();
    const roomTypeSold = new Map<string, number>();
    const villaNights = new Set<string>();

    for (const b of bookings) {
      for (const n of eachNight(b.checkIn, b.checkOut)) {
        if (b.mode === "ROOM") {
          roomSold.set(n, (roomSold.get(n) ?? 0) + 1);
          if (b.roomType) {
            const key = `${n}::${b.roomType}`;
            roomTypeSold.set(key, (roomTypeSold.get(key) ?? 0) + 1);
          }
        } else {
          villaNights.add(n);
        }
      }
    }

    // per-night conflict check — a checkout day frees the night for a new check-in
    let conflict = false;
    let conflictMsg = "";
    for (const n of eachNight(checkIn, checkOut)) {
      if (blockedSet.has(n)) {
        conflict = true;
        conflictMsg = "Some of those dates are currently blocked. Please choose different dates.";
        break;
      }
      if (mode === "villa") {
        if (villaNights.has(n) || (roomSold.get(n) ?? 0) >= 1) {
          conflict = true;
          conflictMsg = "Some bedrooms on those nights are already booked, so the entire villa isn't available then. Try different dates or book individual bedrooms.";
          break;
        }
      } else {
        if (villaNights.has(n) || (roomSold.get(n) ?? 0) >= ROOMS_TOTAL) {
          conflict = true;
          conflictMsg = "All bedrooms are already booked on some of those nights. Please choose different dates.";
          break;
        }
        if (roomType) {
          const typeKey = `${n}::${roomType.label}`;
          const currentCount = roomTypeSold.get(typeKey) ?? 0;
          if (currentCount >= roomType.count) {
            conflict = true;
            conflictMsg = `All ${roomType.label} rooms are already booked for those dates. Please choose a different bedroom or dates.`;
            break;
          }
        }
      }
    }
    if (conflict) {
      return NextResponse.json({ error: conflictMsg }, { status: 409 });
    }

    // authoritative pricing — never trust client amounts
    const quote = quoteStay(checkIn, checkOut, guests, mode, roomTypeId);
    if (!quote) {
      return NextResponse.json({ error: "Could not price this stay." }, { status: 400 });
    }

    // payment split — advance = 25% of total (rounded), balance at check-in
    const amountPaid = paymentPlan === "ADVANCE" ? quote.advanceAmount : quote.totalAmount;
    const amountDue = quote.totalAmount - amountPaid;

    const confirmationCode = `VC-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

    const booking = await db.booking.create({
      data: {
        confirmationCode,
        mode: mode === "room" ? "ROOM" : "VILLA",
        roomType: roomType ? roomType.label : null,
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
        paymentPlan,
        amountPaid,
        amountDue,
        upiRef: upiRef || null,
        paymentStatus: "PENDING", // Reception verifies the UPI payment manually
        status: "CONFIRMED",
        specialRequests: specialRequests || null,
      },
    });

    // Auto-mail booking confirmation to guest
    if (booking.guestEmail) {
      sendBookingConfirmationEmail({
        guestName: booking.guestName,
        guestEmail: booking.guestEmail,
        confirmationCode: booking.confirmationCode,
        mode: booking.mode,
        roomType: booking.roomType,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        nights: booking.nights,
        guests: booking.guests,
        totalAmount: booking.totalAmount,
        amountPaid: booking.amountPaid,
        amountDue: booking.amountDue,
        paymentPlan: booking.paymentPlan,
        paymentStatus: booking.paymentStatus,
      }).catch((err) => console.error("Booking email dispatch error:", err));
    }

    // Auto-mail booking notification alert to host
    sendHostNewBookingAlertEmail({
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      guestPhone: booking.guestPhone,
      confirmationCode: booking.confirmationCode,
      mode: booking.mode,
      roomType: booking.roomType,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      nights: booking.nights,
      guests: booking.guests,
      totalAmount: booking.totalAmount,
      amountPaid: booking.amountPaid,
      amountDue: booking.amountDue,
      paymentPlan: booking.paymentPlan,
      upiRef: booking.upiRef,
      specialRequests: booking.specialRequests,
    }).catch((err) => console.error("Host booking alert email error:", err));

    // Instant web push alert to host PWA
    sendPushNotificationToAdmins({
      title: "New Booking Received! 🏡",
      body: `${booking.guestName} booked ${booking.mode === "ROOM" ? (booking.roomType || "Room") : "Entire Villa"} · ${booking.nights}N (₹${booking.totalAmount.toLocaleString("en-IN")})`,
      url: "/admin#bookings",
      tag: `booking-${booking.id}`,
      data: { bookingId: booking.id, code: booking.confirmationCode },
    }).catch((err) => console.error("Host push notification error:", err));

    return NextResponse.json({
      booking: {
        confirmationCode: booking.confirmationCode,
        mode: booking.mode,
        roomType: booking.roomType,
        guestName: booking.guestName,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        guests: booking.guests,
        totalAmount: booking.totalAmount,
        nights: booking.nights,
        paymentPlan: booking.paymentPlan,
        amountPaid: booking.amountPaid,
        amountDue: booking.amountDue,
        upiRef: booking.upiRef,
        paymentStatus: booking.paymentStatus,
        specialRequests: booking.specialRequests,
      },
    });
  } catch (e) {
    console.error("bookings POST error", e);
    return NextResponse.json({ error: "Server error — please try again." }, { status: 500 });
  }
}
