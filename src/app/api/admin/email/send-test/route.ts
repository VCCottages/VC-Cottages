import { NextRequest, NextResponse } from "next/server";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import {
  sendBookingConfirmationEmail,
  sendPaymentVerifiedEmail,
  sendCancellationEmail,
  sendHostPersonalMessageEmail,
  sendCheckoutReviewEmail,
} from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const { type, email, guestName } = await req.json();
    const targetEmail = email || "vccottageooty@gmail.com";
    const name = guestName || "Valued Guest";

    if (type === "cancellation") {
      await sendCancellationEmail({
        guestName: name,
        guestEmail: targetEmail,
        confirmationCode: "VC-TEST-99",
        mode: "room",
        roomType: "Deluxe Double Room",
        checkIn: "2026-12-24",
        checkOut: "2026-12-26",
        cancellationReason: "Guest requested rescheduling to next month.",
        totalAmount: 6000,
        amountPaid: 1500,
      });
    } else if (type === "payment") {
      await sendPaymentVerifiedEmail({
        guestName: name,
        guestEmail: targetEmail,
        confirmationCode: "VC-TEST-99",
        mode: "room",
        roomType: "Super Deluxe Balcony Room",
        checkIn: "2026-12-24",
        checkOut: "2026-12-26",
        amountPaid: 1500,
        amountDue: 4500,
      });
    } else if (type === "review") {
      await sendCheckoutReviewEmail({
        guestName: name,
        guestEmail: targetEmail,
        confirmationCode: "VC-TEST-99",
        mode: "villa",
        roomType: null,
        checkIn: "2026-12-24",
        checkOut: "2026-12-26",
      });
    } else {
      await sendBookingConfirmationEmail({
        guestName: name,
        guestEmail: targetEmail,
        confirmationCode: "VC-TEST-99",
        mode: "villa",
        roomType: null,
        checkIn: "2026-12-24",
        checkOut: "2026-12-26",
        nights: 2,
        guests: 10,
        totalAmount: 32000,
        amountPaid: 8000,
        amountDue: 24000,
        paymentPlan: "ADVANCE",
        paymentStatus: "PENDING",
      });
    }

    return NextResponse.json({ ok: true, sentTo: targetEmail });
  } catch (err: any) {
    console.error("Test email send error:", err);
    return NextResponse.json({ error: err.message || "Failed to dispatch test email" }, { status: 500 });
  }
}

