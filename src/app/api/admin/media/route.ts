import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { deleteR2Object } from "@/lib/r2";

export const dynamic = "force-dynamic";

// GET /api/admin/media — Host views all property images
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const { searchParams } = new URL(req.url);
    const propertyId = searchParams.get("propertyId");
    const category = searchParams.get("category");

    const where: any = {};
    if (propertyId && propertyId !== "ALL" && propertyId !== "all") {
      where.propertyId = propertyId;
    }
    if (category && category !== "ALL" && category !== "All") {
      where.category = category;
    }

    const images = await db.propertyImage.findMany({
      where,
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });

    const totalCount = await db.propertyImage.count();
    const mistyCount = await db.propertyImage.count({ where: { propertyId: "ooty-royal-misty" } });
    const blossomCount = await db.propertyImage.count({ where: { propertyId: "vc-royal-blossom" } });

    return NextResponse.json({
      ok: true,
      images,
      stats: {
        total: totalCount,
        misty: mistyCount,
        blossom: blossomCount,
      },
    });
  } catch (error: any) {
    console.error("Error fetching admin property images:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to fetch property images" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/media — Host removes a property image
export async function DELETE(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json().catch(() => ({}));
    const { searchParams } = new URL(req.url);
    const id = body.id || searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { ok: false, error: "Image ID is required for deletion" },
        { status: 400 }
      );
    }

    const existing = await db.propertyImage.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { ok: false, error: "Property image not found" },
        { status: 404 }
      );
    }

    // Delete from Cloudflare R2 bucket
    if (existing.fileKey) {
      await deleteR2Object({ fileKey: existing.fileKey });
    }

    // Delete record from database
    await db.propertyImage.delete({
      where: { id },
    });

    return NextResponse.json({
      ok: true,
      message: "Property image removed successfully",
      id,
    });
  } catch (error: any) {
    console.error("Error deleting property image:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to delete property image" },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/media — Host updates image metadata (caption, category, property, order)
export async function PATCH(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json();
    const { id, caption, category, propertyId, roomGroup, order, isFeatured } = body;

    if (!id) {
      return NextResponse.json(
        { ok: false, error: "Image ID is required" },
        { status: 400 }
      );
    }

    const data: any = {};
    if (caption !== undefined) data.caption = String(caption).trim();
    if (category !== undefined) data.category = String(category).trim();
    if (propertyId !== undefined) data.propertyId = String(propertyId).trim();
    if (roomGroup !== undefined) data.roomGroup = roomGroup ? String(roomGroup).trim() : null;
    if (order !== undefined) data.order = Number(order);
    if (isFeatured !== undefined) data.isFeatured = Boolean(isFeatured);

    const updated = await db.propertyImage.update({
      where: { id },
      data,
    });

    return NextResponse.json({ ok: true, image: updated });
  } catch (error: any) {
    console.error("Error updating property image:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to update property image" },
      { status: 500 }
    );
  }
}

