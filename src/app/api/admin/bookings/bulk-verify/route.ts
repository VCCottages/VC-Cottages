import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { sendPaymentVerifiedEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

// POST /api/admin/bookings/bulk-verify → batch verify UPI payments cleanly
export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json().catch(() => ({}));
    const ids: string[] = Array.isArray(body.ids)
      ? body.ids.filter((id: unknown): id is string => typeof id === "string" && id.trim().length > 0)
      : [];

    if (ids.length === 0) {
      return NextResponse.json({ error: "No booking IDs supplied." }, { status: 400 });
    }

    const targets = await db.booking.findMany({
      where: {
        id: { in: ids },
        paymentStatus: { not: "VERIFIED" },
      },
    });

    if (targets.length === 0) {
      return NextResponse.json({ ok: true, updatedCount: 0 });
    }

    const res = await db.booking.updateMany({
      where: { id: { in: targets.map((b) => b.id) } },
      data: { paymentStatus: "VERIFIED" },
    });

    // Fire verification receipt emails asynchronously for eligible direct bookings
    for (const booking of targets) {
      if (
        booking.guestEmail &&
        !booking.guestEmail.endsWith("@direct.vccottages.com") &&
        booking.guestEmail !== "ota-sync@vccottages.com"
      ) {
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
        }).catch((err) => console.error("Bulk verify email error:", err));
      }
    }

    return NextResponse.json({ ok: true, updatedCount: res.count });
  } catch (err) {
    console.error("POST /api/admin/bookings/bulk-verify error:", err);
    return NextResponse.json({ error: "Batch verification failed." }, { status: 500 });
  }
}
