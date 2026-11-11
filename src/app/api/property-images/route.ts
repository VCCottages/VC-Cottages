import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// GET /api/property-images — Public endpoint to fetch property images uploaded by host
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const propertyId = searchParams.get("propertyId");
    const category = searchParams.get("category");

    const where: any = {};
    if (propertyId && propertyId !== "all" && propertyId !== "ALL") {
      // allow matching specific property or images marked for all properties
      where.OR = [{ propertyId }, { propertyId: "all" }];
    }
    if (category && category !== "all" && category !== "ALL") {
      where.category = category;
    }

    const images = await db.propertyImage.findMany({
      where,
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({
      ok: true,
      images: images.map((img) => ({
        id: img.id,
        propertyId: img.propertyId,
        url: img.url,
        caption: img.caption || "VC Cottages",
        category: img.category,
        roomGroup: img.roomGroup,
        isFeatured: img.isFeatured,
        createdAt: img.createdAt,
      })),
    });
  } catch (error: any) {
    console.error("Error fetching public property images:", error);
    return NextResponse.json({ ok: false, images: [] }, { status: 500 });
  }
}

