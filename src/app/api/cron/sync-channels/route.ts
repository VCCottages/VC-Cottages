import { NextRequest, NextResponse } from "next/server";
import { isHost } from "@/lib/hostAuth";
import { syncChannelFeeds } from "@/lib/channelSync";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return handleSyncCron(req);
}

export async function POST(req: NextRequest) {
  return handleSyncCron(req);
}

async function handleSyncCron(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  const isVercelCron = cronSecret && authHeader === `Bearer ${cronSecret}`;
  const isHostAuthenticated = isHost(req);

  if (cronSecret && !isVercelCron && !isHostAuthenticated) {
    return NextResponse.json({ error: "Unauthorized cron execution" }, { status: 401 });
  }

  try {
    const result = await syncChannelFeeds();
    return NextResponse.json({
      ok: true,
      timestamp: new Date().toISOString(),
      ...result,
    });
  } catch (error: any) {
    console.error("Channel sync cron error:", error);
    return NextResponse.json(
      { ok: false, error: error.message || "Cron sync failed" },
      { status: 500 }
    );
  }
}
