import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getProperty, type PropertyId } from "@/lib/cottage";
import { generateIcalFeed } from "@/lib/icalEngine";

export const dynamic = "force-dynamic";

/**
 * Public iCalendar export endpoint for Airbnb, Booking.com, Vrbo, Agoda
 * GET /api/calendar/export?propertyId=ooty-royal-misty
 */
export async function GET(req: NextRequest) {
  try {
    const propertyParam = req.nextUrl.searchParams.get("propertyId") || "ooty-royal-misty";
    const propertyId: PropertyId =
      propertyParam === "vc-royal-blossom" ? "vc-royal-blossom" : "ooty-royal-misty";

    const property = getProperty(propertyId);

    // Fetch confirmed bookings and blocked dates in parallel
    const [bookings, blockedDates] = await Promise.all([
      db.booking.findMany({
        where: {
          status: "CONFIRMED",
          propertyId,
        },
        select: {
          confirmationCode: true,
          mode: true,
          roomType: true,
          guestName: true,
          checkIn: true,
          checkOut: true,
          nights: true,
        },
      }),
      db.blockedDate.findMany({
        select: {
          date: true,
          reason: true,
        },
      }),
    ]);

    const icsContent = generateIcalFeed({
      propertyName: property.name,
      propertyId,
      bookings,
      blockedDates,
    });

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `inline; filename="vc-cottages-${propertyId}.ics"`,
        "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
        Pragma: "no-cache",
      },
    });
  } catch (error: any) {
    console.error("Error generating iCal export feed:", error);
    return new NextResponse("Error generating calendar feed", { status: 500 });
  }
}

export async function HEAD(req: NextRequest) {
  const propertyParam = req.nextUrl.searchParams.get("propertyId") || "ooty-royal-misty";
  const propertyId: PropertyId =
    propertyParam === "vc-royal-blossom" ? "vc-royal-blossom" : "ooty-royal-misty";

  return new NextResponse(null, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="vc-cottages-${propertyId}.ics"`,
      "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
      Pragma: "no-cache",
    },
  });
}

