import { NextRequest, NextResponse } from "next/server";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { isEmailConfigured } from "@/lib/email";
import { COTTAGE } from "@/lib/cottage";

export const dynamic = "force-dynamic";

function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!user || !domain) return email;
  if (user.length <= 2) return `${user[0]}*@${domain}`;
  return `${user.slice(0, 2)}***${user.slice(-1)}@${domain}`;
}

// GET /api/admin/email/status → authentic SMTP configuration status
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  const smtpHost =
    process.env.SMTP_HOST ||
    (process.env.SMTP_USER?.endsWith("@gmail.com") ? "smtp.gmail.com" : null);
  const smtpUser = process.env.SMTP_USER || "";
  const fromEmail = process.env.SMTP_FROM || smtpUser || COTTAGE.email;

  return NextResponse.json({
    configured: isEmailConfigured(),
    smtpHost,
    smtpUserMasked: smtpUser ? maskEmail(smtpUser) : null,
    fromEmail,
  });
}
