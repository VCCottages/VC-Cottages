import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const [count, latest] = await Promise.all([
      db.pushSubscription.count(),
      db.pushSubscription.findFirst({
        orderBy: { updatedAt: "desc" },
        select: { updatedAt: true, userAgent: true },
      }),
    ]);

    return NextResponse.json({
      deviceCount: count,
      latestActivity: latest?.updatedAt ?? null,
      latestAgent: latest?.userAgent ?? null,
    });
  } catch (error) {
    console.error("push status error:", error);
    return NextResponse.json({ deviceCount: 0, latestActivity: null }, { status: 500 });
  }
}
