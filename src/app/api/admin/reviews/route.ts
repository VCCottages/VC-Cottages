import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

// GET /api/admin/reviews - Host views all reviews (APPROVED, PENDING, HIDDEN)
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const reviews = await db.review.findMany({
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ ok: true, reviews });
  } catch (error) {
    console.error("Error fetching admin reviews:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}

// POST /api/admin/reviews - Host logs/imports a verified guest or Google review manually
export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const city = body.city ? String(body.city).trim().slice(0, 60) : null;
    const rating = Math.min(5, Math.max(1, parseInt(String(body.rating ?? 5), 10) || 5));
    const text = String(body.text ?? "").trim();
    const stayType = body.stayType ? String(body.stayType).trim().slice(0, 60) : "Full Villa Stay";
    const stayDate = body.stayDate ? String(body.stayDate).trim().slice(0, 40) : null;
    const propertyId =
      body.propertyId === "ooty-royal-misty" || body.propertyId === "vc-royal-blossom"
        ? body.propertyId
        : null;
    const source = ["WEBSITE", "GOOGLE", "VERIFIED_GUEST"].includes(String(body.source))
      ? String(body.source)
      : "GOOGLE";
    const postedToGoogle = Boolean(body.postedToGoogle) || source === "GOOGLE";
    const isFeatured = Boolean(body.isFeatured);

    if (name.length < 2) {
      return NextResponse.json({ ok: false, error: "Reviewer name is required." }, { status: 400 });
    }
    if (text.length < 5) {
      return NextResponse.json({ ok: false, error: "Review text is too short." }, { status: 400 });
    }

    const avatarHues = [18, 32, 45, 140, 185, 210, 265, 310];
    const avatarHue = avatarHues[Math.floor(Math.random() * avatarHues.length)];

    const created = await db.review.create({
      data: {
        propertyId,
        name: name.slice(0, 60),
        city,
        rating,
        text: text.slice(0, 2000),
        stayType,
        stayDate,
        avatarHue,
        status: "APPROVED",
        postedToGoogle,
        source,
        isFeatured,
      },
    });

    return NextResponse.json({ ok: true, review: created });
  } catch (error) {
    console.error("Error creating admin review:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to add review" },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/reviews - Update review status, Google flag, featured flag, property, or host reply
export async function PATCH(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json();
    const { id, status, postedToGoogle, isFeatured, propertyId, hostReply, rating, text } = body;

    if (!id) {
      return NextResponse.json({ ok: false, error: "Review ID required" }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (status && ["APPROVED", "PENDING", "HIDDEN"].includes(status)) data.status = status;
    if (postedToGoogle !== undefined) data.postedToGoogle = Boolean(postedToGoogle);
    if (isFeatured !== undefined) data.isFeatured = Boolean(isFeatured);
    if (propertyId !== undefined) {
      data.propertyId =
        propertyId === "ooty-royal-misty" || propertyId === "vc-royal-blossom"
          ? propertyId
          : null;
    }
    if (rating !== undefined) {
      data.rating = Math.min(5, Math.max(1, Number(rating) || 5));
    }
    if (text !== undefined) {
      data.text = String(text).trim().slice(0, 2000);
    }
    if (hostReply !== undefined) {
      const cleanReply = String(hostReply ?? "").trim().slice(0, 1000);
      data.hostReply = cleanReply || null;
      data.repliedAt = cleanReply ? new Date() : null;
    }

    const updated = await db.review.update({
      where: { id },
      data,
    });

    return NextResponse.json({ ok: true, review: updated });
  } catch (error) {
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
  } catch (error) {
    console.error("Error deleting review:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to delete review" },
      { status: 500 }
    );
  }
}
