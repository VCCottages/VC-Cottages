import { NextRequest } from "next/server";
import { allRoomsForProperty, getProperty, type PropertyId } from "@/lib/cottage";
import { buildPropertyCalendarResponse } from "@/lib/calendarExport";

export const dynamic = "force-dynamic";

function resolveCalendarTarget(
  req: NextRequest,
  filename: string
): { propertyId: PropertyId; roomId: string | null; roomType: string | null } {
  const cleanName = filename.toLowerCase().replace(/\.ics$/i, "");

  let propertyId: PropertyId = "ooty-royal-misty";
  if (
    cleanName.startsWith("vc-royal-blossom") ||
    cleanName.startsWith("royal-blossom") ||
    cleanName.includes("blossom") ||
    cleanName.startsWith("rb-")
  ) {
    propertyId = "vc-royal-blossom";
  } else if (req.nextUrl.searchParams.get("propertyId") === "vc-royal-blossom") {
    propertyId = "vc-royal-blossom";
  }

  // Strip property prefix to inspect optional unit or category suffix
  let suffix = cleanName;
  for (const prefix of [
    "vc-royal-blossom",
    "ooty-royal-misty",
    "royal-blossom",
    "royal-misty",
  ]) {
    if (suffix.startsWith(prefix)) {
      suffix = suffix.slice(prefix.length);
      break;
    }
  }
  suffix = suffix.replace(/^(?:--room--|--type--|--|-)/, "");

  const prop = getProperty(propertyId);
  const rooms = allRoomsForProperty(propertyId);

  const matchedRoom = suffix
    ? rooms.find((r) => r.id.toLowerCase() === suffix) ?? null
    : null;
  const matchedType =
    !matchedRoom && suffix
      ? prop.roomTypes.find((rt) => rt.id.toLowerCase() === suffix) ?? null
      : null;

  return {
    propertyId,
    roomId: matchedRoom?.id ?? null,
    roomType: matchedType?.id ?? null,
  };
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  const target = resolveCalendarTarget(req, filename);
  return buildPropertyCalendarResponse(req, target.propertyId, false, {
    roomId: target.roomId,
    roomType: target.roomType,
  });
}

export async function HEAD(
  req: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  const target = resolveCalendarTarget(req, filename);
  return buildPropertyCalendarResponse(req, target.propertyId, true, {
    roomId: target.roomId,
    roomType: target.roomType,
  });
}
