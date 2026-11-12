import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getProperty, type PropertyId } from "@/lib/cottage";
import { generateIcalFeed } from "@/lib/icalEngine";

export const dynamic = "force-dynamic";

async function handleCalendarRequest(
  req: NextRequest,
  filename: string,
  isHead: boolean = false
) {
  try {
    const cleanName = filename.toLowerCase().replace(/\.ics$/i, "");
    let propertyId: PropertyId = "ooty-royal-misty";

    if (cleanName.includes("blossom") || cleanName.includes("rb")) {
      propertyId = "vc-royal-blossom";
    } else {
      const param = req.nextUrl.searchParams.get("propertyId");
      if (param === "vc-royal-blossom") {
        propertyId = "vc-royal-blossom";
      }
    }

    const property = getProperty(propertyId);

    // If HEAD request (used by some OTA validators to test reachability)
    if (isHead) {
      return new NextResponse(null, {
        status: 200,
        headers: {
          "Content-Type": "text/calendar; charset=utf-8",
          "Content-Disposition": `inline; filename="${propertyId}.ics"`,
          "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
          Pragma: "no-cache",
        },
      });
    }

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
        "Content-Disposition": `inline; filename="${propertyId}.ics"`,
        "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
        Pragma: "no-cache",
      },
    });
  } catch (error: any) {
    console.error("Error generating iCal feed:", error);
    return new NextResponse("Error generating calendar feed", { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  return handleCalendarRequest(req, filename, false);
}

export async function HEAD(
  req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  return handleCalendarRequest(req, filename, true);
}

