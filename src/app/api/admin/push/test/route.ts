import { NextRequest, NextResponse } from "next/server";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { sendPushNotificationToAdmins } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json().catch(() => ({}));
    const title = String(body.title || "VC Cottages Push Test 🏡");
    const message = String(
      body.message || "Push notification system is working! You will receive live alerts for stays and guests."
    );

    const result = await sendPushNotificationToAdmins({
      title,
      body: message,
      url: "/admin",
      tag: `test-push-${Date.now()}`,
      data: { test: true, timestamp: new Date().toISOString() },
    });

    if (result.total === 0) {
      return NextResponse.json({
        success: false,
        warning: "No devices are currently subscribed. Enable notifications on your phone or browser first.",
        result,
      });
    }

    return NextResponse.json({
      success: true,
      message: `Test notification dispatched to ${result.sent} subscribed device(s).`,
      result,
    });
  } catch (error) {
    console.error("test push error:", error);
    return NextResponse.json({ error: "Failed to dispatch test notification." }, { status: 500 });
  }
}
