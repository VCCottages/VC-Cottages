import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { sendCancellationEmail, sendPaymentVerifiedEmail } from "@/lib/email";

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

    const { status, cancellationReason } = body;
    if (!["CONFIRMED", "CANCELLED"].includes(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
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
