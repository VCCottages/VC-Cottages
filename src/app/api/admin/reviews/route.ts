import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

// GET /api/admin/reviews - Host views all reviews (both APPROVED and HIDDEN)
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const reviews = await db.review.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ ok: true, reviews });
  } catch (error: any) {
    console.error("Error fetching admin reviews:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/reviews - Update review status or toggle google flag
export async function PATCH(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json();
    const { id, status, postedToGoogle } = body;

    if (!id) {
      return NextResponse.json({ ok: false, error: "Review ID required" }, { status: 400 });
    }

    const data: any = {};
    if (status) data.status = status;
    if (postedToGoogle !== undefined) data.postedToGoogle = Boolean(postedToGoogle);

    const updated = await db.review.update({
      where: { id },
      data,
    });

    return NextResponse.json({ ok: true, review: updated });
  } catch (error: any) {
    console.error("Error updating admin review:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to update review" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/reviews - Delete an inappropriate/spam review
export async function DELETE(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ ok: false, error: "Review ID required" }, { status: 400 });
    }

    await db.review.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true, message: "Review deleted" });
  } catch (error: any) {
    console.error("Error deleting review:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to delete review" },
      { status: 500 }
    );
  }
}
