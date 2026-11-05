import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { todayIST, addDays } from "@/lib/cottage";
import { sendCheckoutReviewEmail } from "@/lib/email";
import { isHost } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

// GET or POST /api/cron/checkout-reviews
// Scans for guests who checked out today or yesterday (or within last 7 days)
// and have not yet received the departure thank-you & Google review email.
export async function GET(req: NextRequest) {
  return handleCheckoutReviews(req);
}

export async function POST(req: NextRequest) {
  return handleCheckoutReviews(req);
}

async function handleCheckoutReviews(req: NextRequest) {
  // Security check: Allow Vercel Cron (Authorization: Bearer <CRON_SECRET>),
  // or Host Passcode via header/cookie, or if no CRON_SECRET is configured in local dev.
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  const isVercelCron = cronSecret && authHeader === `Bearer ${cronSecret}`;
  const isHostAuthenticated = isHost(req);

  if (cronSecret && !isVercelCron && !isHostAuthenticated) {
    return NextResponse.json({ error: "Unauthorized cron execution" }, { status: 401 });
  }

  try {
    const today = todayIST(); // YYYY-MM-DD in Asia/Kolkata
    // By default, check anyone who checked out today, yesterday, or within the last 7 days
    const searchParams = req.nextUrl.searchParams;
    const forceAll = searchParams.get("force") === "true";
    const minDate = forceAll ? "2020-01-01" : addDays(today, -7);

    const eligibleBookings = await db.booking.findMany({
      where: {
        status: "CONFIRMED",
        reviewEmailSentAt: null,
        checkOut: {
          lte: today,
          gte: minDate,
        },
      },
      orderBy: { checkOut: "desc" },
      take: 20, // batch limit per cron run
    });

    const results: Array<{
      id: string;
      code: string;
      guest: string;
      email: string;
      checkOut: string;
      sent: boolean;
    }> = [];

    for (const b of eligibleBookings) {
      if (!b.guestEmail || !b.guestEmail.includes("@")) continue;

      const sent = await sendCheckoutReviewEmail({
        guestName: b.guestName,
        guestEmail: b.guestEmail,
        confirmationCode: b.confirmationCode,
        mode: b.mode,
        roomType: b.roomType,
        checkIn: b.checkIn,
        checkOut: b.checkOut,
      });

      if (sent) {
        await db.booking.update({
          where: { id: b.id },
          data: { reviewEmailSentAt: new Date() },
        });
      }

      results.push({
        id: b.id,
        code: b.confirmationCode,
        guest: b.guestName,
        email: b.guestEmail,
        checkOut: b.checkOut,
        sent,
      });
    }

    return NextResponse.json({
      ok: true,
      timestamp: new Date().toISOString(),
      todayIST: today,
      processed: results.length,
      successful: results.filter((r) => r.sent).length,
      bookings: results,
    });
  } catch (error: any) {
    console.error("[CRON CHECKOUT REVIEWS ERROR]", error);
    return NextResponse.json(
      { ok: false, error: error.message || "Failed to process checkout reviews" },
      { status: 500 }
    );
  }
}
