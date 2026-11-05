import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { DEFAULT_EMAIL_TEMPLATES, getEffectiveTemplate } from "@/lib/emailTemplates";

export const dynamic = "force-dynamic";

// GET /api/admin/email/templates -> Return all email templates with customized or default values
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const keys = Object.keys(DEFAULT_EMAIL_TEMPLATES);
    const templates = await Promise.all(keys.map((key) => getEffectiveTemplate(key)));

    return NextResponse.json({ templates });
  } catch (error) {
    console.error("Fetch email templates error:", error);
    return NextResponse.json({ error: "Failed to load email templates." }, { status: 500 });
  }
}

// POST /api/admin/email/templates -> Save or update a specific template
export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json();
    const {
      key,
      name,
      description,
      subject,
      preheader,
      badgeText,
      headline,
      bodyText,
      noticeText,
      footerQuote,
      isActive = true,
    } = body;

    if (!key || typeof key !== "string" || !DEFAULT_EMAIL_TEMPLATES[key]) {
      return NextResponse.json({ error: "Invalid template key." }, { status: 400 });
    }

    if (!subject || typeof subject !== "string") {
      return NextResponse.json({ error: "Template subject is required." }, { status: 400 });
    }

    if (!bodyText || typeof bodyText !== "string") {
      return NextResponse.json({ error: "Template body text is required." }, { status: 400 });
    }

    const defaultInfo = DEFAULT_EMAIL_TEMPLATES[key];

    const updated = await db.emailTemplate.upsert({
      where: { key },
      create: {
        key,
        name: name || defaultInfo.name,
        description: description || defaultInfo.description,
        subject,
        preheader: preheader || null,
        badgeText: badgeText || null,
        headline: headline || null,
        bodyText,
        noticeText: noticeText || null,
        footerQuote: footerQuote || null,
        isActive: Boolean(isActive),
      },
      update: {
        name: name || defaultInfo.name,
        description: description || defaultInfo.description,
        subject,
        preheader: preheader || null,
        badgeText: badgeText || null,
        headline: headline || null,
        bodyText,
        noticeText: noticeText || null,
        footerQuote: footerQuote || null,
        isActive: Boolean(isActive),
      },
    });

    return NextResponse.json({ success: true, template: updated });
  } catch (error) {
    console.error("Save email template error:", error);
    return NextResponse.json({ error: "Failed to save email template." }, { status: 500 });
  }
}

