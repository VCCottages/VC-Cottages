import { NextRequest, NextResponse } from "next/server";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { getEffectiveTemplate, getSampleTemplateVariables } from "@/lib/emailTemplates";
import { renderEmail } from "@/lib/emailRenderer";
import { dispatchEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const { key } = await params;
    const body = await req.json().catch(() => ({}));
    const recipientEmail = String(body.recipientEmail || "").trim();

    if (!recipientEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(recipientEmail)) {
      return NextResponse.json({ error: "Please enter a valid recipient email address." }, { status: 400 });
    }

    // Load effective template (or merge with any draft fields passed in body)
    const baseTemplate = await getEffectiveTemplate(key);
    const activeTemplate = {
      ...baseTemplate,
      ...(body.customTemplate || {}),
    };

    const sampleVars = getSampleTemplateVariables();
    const rendered = renderEmail(activeTemplate, sampleVars);

    const sent = await dispatchEmail({
      to: recipientEmail,
      subject: `[TEST] ${rendered.subject}`,
      html: rendered.html,
    });

    if (sent) {
      return NextResponse.json({
        success: true,
        message: `Test email (${activeTemplate.name}) dispatched to ${recipientEmail}. Please check your inbox.`,
      });
    } else {
      return NextResponse.json(
        { error: "Could not send test email. Please verify SMTP credentials in .env." },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Test email dispatch error:", error);
    return NextResponse.json({ error: "Failed to dispatch test email." }, { status: 500 });
  }
}

