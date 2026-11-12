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

    const updated = await db.channelFeed.update({
      where: { id },
      data: {
        ...(name !== undefined && { name: name.trim() }),
        ...(propertyId !== undefined && { propertyId }),
        ...(platform !== undefined && { platform }),
        ...(mode !== undefined && { mode }),
        ...(roomType !== undefined && { roomType }),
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

