import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { sendCancellationEmail, sendPaymentVerifiedEmail } from "@/lib/email";
import { eachNight, ROOMS_TOTAL } from "@/lib/cottage";

export const dynamic = "force-dynamic";

// PATCH /api/bookings/[id] → change status (cancel / reinstate) or verify the UPI payment — host only
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const { id } = await params;
    const body = await req.json();

    if (body.paymentStatus !== undefined) {
      if (!["PENDING", "VERIFIED"].includes(body.paymentStatus)) {
        return NextResponse.json({ error: "Invalid payment status." }, { status: 400 });
      }
      const booking = await db.booking.update({
        where: { id },
        data: { paymentStatus: body.paymentStatus },
      });

      // Auto-mail on payment verification
      if (body.paymentStatus === "VERIFIED" && booking.guestEmail) {
        sendPaymentVerifiedEmail({
          guestName: booking.guestName,
          guestEmail: booking.guestEmail,
          confirmationCode: booking.confirmationCode,
          mode: booking.mode,
          roomType: booking.roomType,
          checkIn: booking.checkIn,
          checkOut: booking.checkOut,
          amountPaid: booking.amountPaid,
          amountDue: booking.amountDue,
        }).catch((err) => console.error("Payment verified email error:", err));
      }

      return NextResponse.json({
        booking: { id: booking.id, status: booking.status, paymentStatus: booking.paymentStatus },
      });
    }

    // Host editing financial or guest details (e.g. recorded OTA payout or guest contact)
    if (
      body.totalAmount !== undefined ||
      body.amountPaid !== undefined ||
      body.channelCommission !== undefined ||
      body.guestName !== undefined ||
      body.guestPhone !== undefined ||
      body.specialRequests !== undefined
    ) {
      const updated = await db.booking.update({
        where: { id },
        data: {
          ...(body.totalAmount !== undefined && { totalAmount: Math.round(Number(body.totalAmount)) }),
          ...(body.amountPaid !== undefined && { amountPaid: Math.round(Number(body.amountPaid)) }),
          ...(body.channelCommission !== undefined && { channelCommission: Math.round(Number(body.channelCommission)) }),
          ...(body.guestName !== undefined && { guestName: String(body.guestName).trim() }),
          ...(body.guestPhone !== undefined && { guestPhone: String(body.guestPhone).trim() }),
          ...(body.specialRequests !== undefined && { specialRequests: String(body.specialRequests).trim() }),
        },
      });
      return NextResponse.json({ booking: updated });
    }

    const { status, cancellationReason } = body;
    if (!["CONFIRMED", "CANCELLED"].includes(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    const existing = await db.booking.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    }

    // Safety: If reinstating a previously cancelled booking, verify no date conflict exists
    if (existing.status === "CANCELLED" && status === "CONFIRMED") {
      const [blocked, otherBookings] = await Promise.all([
        db.blockedDate.findMany({
          where: { date: { gte: existing.checkIn, lt: existing.checkOut } },
          select: { date: true },
        }),
        db.booking.findMany({
          where: {
            id: { not: existing.id },
            status: "CONFIRMED",
            checkOut: { gt: existing.checkIn },
            checkIn: { lt: existing.checkOut },
          },
          select: { mode: true, roomType: true, checkIn: true, checkOut: true },
        }),
      ]);

      if (blocked.length > 0) {
        return NextResponse.json(
          { error: `Cannot reinstate: date ${blocked[0].date} is currently blocked on the calendar.` },
          { status: 409 }
        );
      }

      const roomSold = new Map<string, number>();
      const villaNights = new Set<string>();

      for (const b of otherBookings) {
        for (const n of eachNight(b.checkIn, b.checkOut)) {
          if (b.mode === "ROOM") {
            roomSold.set(n, (roomSold.get(n) ?? 0) + 1);
          } else {
            villaNights.add(n);
          }
        }
      }

      const reqMode = existing.mode === "ROOM" ? "room" : "villa";
      for (const n of eachNight(existing.checkIn, existing.checkOut)) {
        if (reqMode === "villa") {
          if (villaNights.has(n) || (roomSold.get(n) ?? 0) >= 1) {
            return NextResponse.json(
              { error: `Cannot reinstate: night ${n} already has another booking.` },
              { status: 409 }
            );
          }
        } else {
          if (villaNights.has(n) || (roomSold.get(n) ?? 0) >= ROOMS_TOTAL) {
            return NextResponse.json(
              { error: `Cannot reinstate: night ${n} has all bedrooms booked.` },
              { status: 409 }
            );
          }
        }
      }
    }

    const booking = await db.booking.update({
      where: { id },
      data: {
        status,
        cancellationReason:
          status === "CANCELLED"
            ? typeof cancellationReason === "string" && cancellationReason.trim()
              ? cancellationReason.trim()
              : "Cancelled by host"
            : null,
        cancelledAt: status === "CANCELLED" ? new Date() : null,
      },
    });

    // Auto-mail on cancellation
    if (status === "CANCELLED" && booking.guestEmail) {
      sendCancellationEmail({
        guestName: booking.guestName,
        guestEmail: booking.guestEmail,
        confirmationCode: booking.confirmationCode,
        mode: booking.mode,
        roomType: booking.roomType,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        cancellationReason: booking.cancellationReason,
        totalAmount: booking.totalAmount,
        amountPaid: booking.amountPaid,
      }).catch((err) => console.error("Cancellation email error:", err));
    }

    return NextResponse.json({
      booking: {
        id: booking.id,
        status: booking.status,
        cancellationReason: booking.cancellationReason,
        cancelledAt: booking.cancelledAt,
      },
    });
  } catch (e) {
    console.error("booking PATCH error", e);
    return NextResponse.json({ error: "Update failed." }, { status: 500 });
  }
}
