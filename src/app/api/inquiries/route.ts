import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { sendHostInquiryAlertEmail } from "@/lib/email";
import { sendPushNotificationToAdmins } from "@/lib/push";

export const dynamic = "force-dynamic";

// GET /api/inquiries — guest PII, host only
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const inquiries = await db.inquiry.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json({ inquiries });
  } catch (e) {
    console.error("inquiries GET error", e);
    return NextResponse.json({ inquiries: [] }, { status: 500 });
  }
}

// POST /api/inquiries — contact form
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const message = String(body.message ?? "").trim();

    if (name.length < 2) {
      return NextResponse.json({ error: "Please share your name." }, { status: 400 });
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
    }
    if (message.length < 5) {
      return NextResponse.json({ error: "Message is a little short." }, { status: 400 });
    }

    const inquiry = await db.inquiry.create({
      data: { name, email, phone: phone || "not provided", message: message.slice(0, 2000) },
    });

    // Auto-alert host via email
    sendHostInquiryAlertEmail({
      name,
      email,
      phone,
      message,
    }).catch((err) => console.error("Host inquiry alert email error:", err));

    // Instant web push alert to host PWA
    sendPushNotificationToAdmins({
      title: "New Guest Inquiry 💬",
      body: `${name}: "${message.slice(0, 90)}${message.length > 90 ? "…" : ""}"`,
      url: "/admin#inquiries",
      tag: `inquiry-${inquiry.id}`,
      data: { inquiryId: inquiry.id, name, phone },
    }).catch((err) => console.error("Host inquiry push error:", err));

    return NextResponse.json({ inquiry: { id: inquiry.id } });
  } catch (e) {
    console.error("inquiries POST error", e);
    return NextResponse.json({ error: "Server error — please try again." }, { status: 500 });
  }
}
