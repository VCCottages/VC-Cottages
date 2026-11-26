import { NextRequest } from "next/server";
import { type PropertyId } from "@/lib/cottage";
import { buildPropertyCalendarResponse } from "@/lib/calendarExport";

export const dynamic = "force-dynamic";

function resolvePropertyId(req: NextRequest, filename: string): PropertyId {
  const cleanName = filename.toLowerCase().replace(/\.ics$/i, "");
  if (cleanName.includes("blossom") || cleanName.includes("rb")) {
    return "vc-royal-blossom";
  }
  const param = req.nextUrl.searchParams.get("propertyId");
  if (param === "vc-royal-blossom") {
    return "vc-royal-blossom";
  }
  return "ooty-royal-misty";
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  return buildPropertyCalendarResponse(req, resolvePropertyId(req, filename), false);
}

export async function HEAD(
  req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  return buildPropertyCalendarResponse(req, resolvePropertyId(req, filename), true);
}
