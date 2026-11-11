import { NextRequest, NextResponse } from "next/server";
import { getEffectiveTemplate, getSampleTemplateVariables } from "@/lib/emailTemplates";
import { renderEmail } from "@/lib/emailRenderer";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

// GET /api/admin/email/preview?type=booking|payment|cancellation|checkout_review|host_alert_booking|host_alert_inquiry
// Renders the exact luxury Dark + Royal Gold HTML email template directly in the browser for instant preview (host only)
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  const searchParams = req.nextUrl.searchParams;
  const rawType = searchParams.get("type") || "booking";
  const type = rawType === "review" || rawType === "checkout" ? "checkout_review" : rawType;

  const template = await getEffectiveTemplate(type);
  const sampleVars = getSampleTemplateVariables();
  const rendered = renderEmail(template, sampleVars);

  return new NextResponse(rendered.html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}

// POST /api/admin/email/preview -> Renders preview of draft/customized template before saving (host only)
export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const body = await req.json();
    const { template: draftTemplate, variables } = body;

    if (!draftTemplate || !draftTemplate.key) {
      return NextResponse.json({ error: "Template data required." }, { status: 400 });
    }

    const baseTemplate = await getEffectiveTemplate(draftTemplate.key);
    const activeTemplate = {
      ...baseTemplate,
      ...draftTemplate,
    };

    const rendered = renderEmail(activeTemplate, variables || {});

    return NextResponse.json({
      subject: rendered.subject,
      preheader: rendered.preheader,
      html: rendered.html,
    });
  } catch (error) {
    console.error("Preview render error:", error);
    return NextResponse.json({ error: "Failed to render preview." }, { status: 500 });
  }
}
