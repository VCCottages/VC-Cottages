import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { DEFAULT_EMAIL_TEMPLATES } from "@/lib/emailTemplates";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const { key } = await params;

    if (!DEFAULT_EMAIL_TEMPLATES[key]) {
      return NextResponse.json({ error: "Invalid template key." }, { status: 400 });
    }

    // Delete custom record from database so it falls back to defaults
    await db.emailTemplate.deleteMany({
      where: { key },
    });

    const defaultTemplate = {
      key,
      ...DEFAULT_EMAIL_TEMPLATES[key],
    };

    return NextResponse.json({
      success: true,
      message: `Template "${defaultTemplate.name}" has been reset to default.`,
      template: defaultTemplate,
    });
  } catch (error) {
    console.error("Reset email template error:", error);
    return NextResponse.json({ error: "Failed to reset email template." }, { status: 500 });
  }
}

