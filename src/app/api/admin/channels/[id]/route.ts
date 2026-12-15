import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

/**
 * PUT /api/admin/channels/[id] — Update channel feed details or toggle active status
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const { id } = await params;
    const body = await req.json();

    const {
      name,
      propertyId,
      platform,
      mode,
      roomType,
      icsUrl,
      color,
      commissionPercent,
      autoBlock,
      isActive,
    } = body;

    if (icsUrl !== undefined) {
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(String(icsUrl).trim());
      } catch {
        return NextResponse.json({ error: "Invalid iCal URL format" }, { status: 400 });
      }
      if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
        return NextResponse.json(
          { error: "iCal URL must start with https:// or http://" },
          { status: 400 }
        );
      }
    }

    const normalizedMode =
      mode !== undefined ? (String(mode).toUpperCase() === "ROOM" ? "ROOM" : "VILLA") : undefined;
    const resolvedRoomType =
      normalizedMode === "VILLA"
        ? null
        : roomType !== undefined
        ? roomType
          ? String(roomType).trim()
          : null
        : undefined;

    if (normalizedMode === "ROOM" && resolvedRoomType === null) {
      return NextResponse.json(
        { error: "Please select a room unit or category for an Individual Room feed" },
        { status: 400 }
      );
    }

    const updated = await db.channelFeed.update({
      where: { id },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(propertyId !== undefined && { propertyId }),
        ...(platform !== undefined && { platform }),
        ...(normalizedMode !== undefined && { mode: normalizedMode }),
        ...(resolvedRoomType !== undefined && { roomType: resolvedRoomType }),
        ...(icsUrl !== undefined && { icsUrl: icsUrl.trim() }),
        ...(color !== undefined && { color }),
        ...(commissionPercent !== undefined && {
          commissionPercent: Number(commissionPercent),
        }),
        ...(autoBlock !== undefined && { autoBlock: Boolean(autoBlock) }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });

    return NextResponse.json({ feed: updated });
  } catch (error: any) {
    console.error("Error updating channel feed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * DELETE /api/admin/channels/[id] — Delete channel feed
 * Optional query param ?deleteBookings=true to also remove imported external bookings
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const { id } = await params;
    const deleteBookings = req.nextUrl.searchParams.get("deleteBookings") === "true";

    if (deleteBookings) {
      await db.booking.deleteMany({
        where: { channelFeedId: id },
      });
    }

    await db.channelFeed.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting channel feed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

