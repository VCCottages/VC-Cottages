import { NextRequest } from "next/server";
import { type PropertyId } from "@/lib/cottage";
import { buildPropertyCalendarResponse } from "@/lib/calendarExport";

export const dynamic = "force-dynamic";

function resolvePropertyId(req: NextRequest): PropertyId {
  const param = req.nextUrl.searchParams.get("propertyId");
  return param === "vc-royal-blossom" ? "vc-royal-blossom" : "ooty-royal-misty";
}

/**
 * Public iCalendar export endpoint for Airbnb, Booking.com, Vrbo, Agoda, MakeMyTrip.
 * GET /api/calendar/export?propertyId=ooty-royal-misty[&roomType=gf-bedroom]
 */
export async function GET(req: NextRequest) {
  return buildPropertyCalendarResponse(req, resolvePropertyId(req), false);
}

export async function HEAD(req: NextRequest) {
  return buildPropertyCalendarResponse(req, resolvePropertyId(req), true);
}
