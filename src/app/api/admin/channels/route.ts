import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/channels — List all channel feeds with reservation counts
 */
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const feeds = await db.channelFeed.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: {
            bookings: {
              where: { status: "CONFIRMED" },
            },
          },
        },
      },
    });

    return NextResponse.json({ feeds });
  } catch (error: any) {
    console.error("Error fetching channel feeds:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * POST /api/admin/channels — Create a new channel feed
 */
export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json();
    const {
      name,
      propertyId = "ooty-royal-misty",
      platform = "AIRBNB",
      mode = "VILLA",
      roomType,
      icsUrl,
      color,
      commissionPercent = 18.0,
      autoBlock = true,
    } = body;

    if (!name || !icsUrl) {
      return NextResponse.json(
        { error: "Feed Name and iCal URL are required" },
        { status: 400 }
      );
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(icsUrl.trim());
    } catch {
      return NextResponse.json(
        { error: "Invalid iCal URL format" },
        { status: 400 }
      );
    }
    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
      return NextResponse.json(
        { error: "iCal URL must start with https:// or http://" },
        { status: 400 }
      );
    }

    const normalizedMode = String(mode).toUpperCase() === "ROOM" ? "ROOM" : "VILLA";
    const cleanRoomType = normalizedMode === "ROOM" && roomType ? String(roomType).trim() : null;
    if (normalizedMode === "ROOM" && !cleanRoomType) {
      return NextResponse.json(
        { error: "Please select which room unit or category this room feed belongs to" },
        { status: 400 }
      );
    }

    // Default color branding per platform if not specified
    let defaultColor = color;
    if (!defaultColor) {
      switch (platform) {
        case "AIRBNB":
          defaultColor = "#FF5A5F";
          break;
        case "BOOKING_COM":
          defaultColor = "#003580";
          break;
        case "AGODA":
          defaultColor = "#5C2D91";
          break;
        case "MAKEMYTRIP":
          defaultColor = "#EB2026";
          break;
        case "VRBO":
          defaultColor = "#002F6C";
          break;
        default:
          defaultColor = "#D97706";
      }
    }

    const feed = await db.channelFeed.create({
      data: {
        name: name.trim(),
        propertyId,
        platform,
        mode: normalizedMode,
        roomType: cleanRoomType,
        icsUrl: icsUrl.trim(),
        color: defaultColor,
        commissionPercent: Number(commissionPercent) || 18.0,
        autoBlock: Boolean(autoBlock),
      },
    });

    return NextResponse.json({ feed });
  } catch (error: any) {
    console.error("Error creating channel feed:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

