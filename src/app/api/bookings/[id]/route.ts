import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// PATCH /api/bookings/[id] → change status (cancel / reinstate)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { status } = await req.json();
    if (!["CONFIRMED", "CANCELLED"].includes(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    const booking = await db.booking.update({
      where: { id },
      data: { status },
    });
    return NextResponse.json({ booking: { id: booking.id, status: booking.status } });
  } catch (e) {
    console.error("booking PATCH error", e);
    return NextResponse.json({ error: "Update failed." }, { status: 500 });
  }
}
