import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { sendCheckoutReviewEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

// POST /api/admin/bookings/[id]/send-review
// Manually triggers the Departure Thank You & Review Request email for a specific booking.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const { id } = await params;
    const booking = await db.booking.findUnique({
      where: { id },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (!booking.guestEmail || !booking.guestEmail.includes("@")) {
      return NextResponse.json({ error: "Guest has no valid email address" }, { status: 400 });
    }

    const sent = await sendCheckoutReviewEmail({
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      confirmationCode: booking.confirmationCode,
      mode: booking.mode,
      roomType: booking.roomType,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
    });

    if (!sent) {
      return NextResponse.json(
        { error: "Failed to dispatch email. Please verify SMTP settings." },
        { status: 500 }
      );
    }

    const updated = await db.booking.update({
      where: { id: booking.id },
      data: { reviewEmailSentAt: new Date() },
    });

    return NextResponse.json({
      ok: true,
      booking: updated,
      message: `Departure thank-you & review email sent to ${booking.guestEmail}!`,
    });
  } catch (error: any) {
    console.error("[ADMIN SEND REVIEW ERROR]", error);
    return NextResponse.json(
      { error: error.message || "Failed to send review email" },
      { status: 500 }
    );
  }
}
