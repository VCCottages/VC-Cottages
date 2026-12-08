import nodemailer from "nodemailer";
import path from "path";
import fs from "fs";
import { COTTAGE, formatINR, formatDateShort, whatsappLink } from "@/lib/cottage";
import { BASE_URL } from "@/lib/siteUrl";
import { getEffectiveTemplate } from "./emailTemplates";
import { renderEmail } from "./emailRenderer";

// ─── SMTP Transporter Setup ───
const SMTP_HOST = process.env.SMTP_HOST || (process.env.SMTP_USER?.endsWith("@gmail.com") ? "smtp.gmail.com" : "");
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_SECURE = process.env.SMTP_SECURE === "true";
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || process.env.SMTP_PASSWORD || "";
const SMTP_FROM = process.env.SMTP_FROM || `"VC Cottages" <${SMTP_USER || COTTAGE.email}>`;

export function isEmailConfigured(): boolean {
  return !!(SMTP_HOST && SMTP_USER && SMTP_PASS);
}

function createTransporter() {
  if (!isEmailConfigured()) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465 ? true : SMTP_SECURE,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
}

function getLogoAttachment() {
  const logoPath = path.join(process.cwd(), "public", "images", "logo", "vc-logo.png");
  const fallbackPath = path.join(process.cwd(), "public", "images", "vc-logo.png");
  const resolvedPath = fs.existsSync(logoPath) ? logoPath : (fs.existsSync(fallbackPath) ? fallbackPath : null);
  if (resolvedPath) {
    return [
      {
        filename: "vc-logo.png",
        path: resolvedPath,
        cid: "vclogo",
      },
    ];
  }
  return [];
}

// ─── Luxury HTML Email Master Template (Dark + Royal Gold Theme) ───
export function wrapLuxuryEmailTemplate({
  title,
  preheader,
  contentHtml,
}: {
  title: string;
  preheader: string;
  contentHtml: string;
}): string {
  const whatsappUrl = whatsappLink("Hello VC Cottages! I have an inquiry regarding my booking.");
  const mapsUrl = "https://www.google.com/maps/search/?api=1&query=11.342329,76.761467";

  return `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>${title}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #0b110d;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
      color: #ede5d8;
    }
    table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    td { padding: 0; }
    img { border: 0; outline: none; text-decoration: none; display: block; }
    .container {
      width: 100%;
      max-width: 600px;
      margin: 0 auto;
      background-color: #141b16;
      border-radius: 20px;
      overflow: hidden;
      border: 1px solid #785a21;
      box-shadow: 0 12px 40px rgba(0,0,0,0.7), 0 0 1px rgba(212,175,55,0.4);
    }
    .header-table {
      width: 100%;
      background: linear-gradient(145deg, #070c09 0%, #101913 50%, #1a170e 100%);
      padding: 38px 24px 30px;
      text-align: center;
      border-bottom: 1px solid #3d2f13;
    }
    .brand-crest { margin: 0 auto 12px auto; width: 115px; max-width: 120px; height: auto; }
    .brand-name {
      font-family: 'Georgia', serif;
      font-size: 25px;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: 2px;
      margin: 0;
      text-transform: uppercase;
      text-shadow: 0 2px 10px rgba(0,0,0,0.5);
    }
    .brand-tagline {
      color: #d4af37;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 2.5px;
      margin-top: 7px;
      font-weight: 600;
    }
    .gold-divider {
      height: 2px;
      width: 80px;
      background: linear-gradient(90deg, transparent, #d4af37, #fae29c, #d4af37, transparent);
      margin: 18px auto 0;
    }
    .body-padding { padding: 34px 32px 30px; }
    .greeting-pill {
      display: inline-block;
      background-color: #211c11;
      border: 1px solid #6e501b;
      color: #f5c862;
      padding: 4px 14px;
      border-radius: 20px;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.2px;
      margin-bottom: 12px;
    }
    .salutation {
      font-family: 'Georgia', serif;
      font-size: 23px;
      font-weight: 700;
      color: #f7eedb;
      margin: 0 0 14px;
    }
    .lead-paragraph {
      font-size: 15px;
      line-height: 1.7;
      color: #d6ded8;
      margin: 0 0 22px;
    }
    .card-box {
      background-color: #1a231d;
      border: 1px solid #3d3118;
      border-radius: 14px;
      padding: 22px;
      margin: 24px 0;
      box-shadow: inset 0 1px 0 rgba(255,255,255,0.03);
    }
    .code-banner {
      background: #101612;
      border: 1px dashed #d4af37;
      border-radius: 10px;
      padding: 12px 16px;
      text-align: center;
      margin-bottom: 18px;
    }
    .code-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1.8px;
      color: #caa23c;
      font-weight: 600;
      margin: 0 0 4px;
    }
    .code-value {
      font-family: 'Courier New', Courier, monospace;
      font-size: 21px;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: 1.5px;
      margin: 0;
    }
    .detail-row {
      width: 100%;
      border-bottom: 1px solid #2b362f;
      padding: 9px 0;
      font-size: 14px;
    }
    .detail-row:last-child { border-bottom: none; }
    .detail-label { color: #9aa89f; width: 40%; vertical-align: top; }
    .detail-value { font-weight: 600; color: #fdf6e2; text-align: right; width: 60%; vertical-align: top; }
    .badge-status { display: inline-block; padding: 5px 14px; border-radius: 20px; font-size: 12px; font-weight: 700; }
    .badge-confirmed { background-color: #0f2b1d; border: 1px solid #165b38; color: #6ee7b7; }
    .badge-pending { background-color: #2b1d06; border: 1px solid #6e4c10; color: #fcd34d; }
    .badge-cancelled { background-color: #2e0f0f; border: 1px solid #6b1e1e; color: #fca5a5; }
    .reason-card { background-color: #241111; border: 1px solid #5c1e1e; border-radius: 12px; padding: 18px; margin: 22px 0; }
    .perks-grid { background-color: #18201a; border: 1px solid #3d3118; border-radius: 12px; padding: 18px; margin: 24px 0; }
    .perk-item { font-size: 13.5px; color: #ced7d0; padding: 5px 0; line-height: 1.6; }
    .btn-primary {
      display: inline-block;
      background: linear-gradient(135deg, #d4af37 0%, #b8860b 50%, #946508 100%);
      color: #120e06 !important;
      padding: 13px 32px;
      border-radius: 30px;
      text-decoration: none;
      font-size: 14px;
      font-weight: 700;
      box-shadow: 0 4px 16px rgba(212,175,55,0.35);
      text-align: center;
      border: 1px solid #f6d274;
      letter-spacing: 0.3px;
    }
    .btn-secondary {
      display: inline-block;
      background: #18221b;
      color: #f3cf7a !important;
      border: 1px solid #694f1c;
      padding: 12px 26px;
      border-radius: 30px;
      text-decoration: none;
      font-size: 13px;
      font-weight: 600;
      text-align: center;
      margin-left: 8px;
    }
    .signoff-box { margin-top: 32px; border-top: 1px solid #2d2412; padding-top: 22px; }
    .quote-text { font-family: 'Georgia', serif; font-style: italic; color: #a4977f; font-size: 14px; line-height: 1.6; margin: 0 0 10px; }
    .signoff-author { font-size: 14px; font-weight: 700; color: #fdf6e2; margin: 0; }
    .signoff-role { font-size: 12px; color: #d4af37; margin: 2px 0 0; }
    .footer-table { width: 100%; background-color: #0b0f0c; border-top: 1px solid #2d2412; padding: 30px 24px; text-align: center; color: #9aa89f; font-size: 12px; line-height: 1.7; }
    .footer-link { color: #d4af37; text-decoration: none; }
  </style>
</head>
<body>
  <!-- Preheader text hidden in body -->
  <div style="display:none;font-size:1px;color:#333;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">
    ${preheader}
  </div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding: 28px 10px;">
    <tr>
      <td align="center">
        <div class="container">
          <!-- Header with Logo and Metallic Brand Look -->
          <table class="header-table" role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td align="center">
                <img src="cid:vclogo" alt="VC Cottages Crest" class="brand-crest" width="115" style="display:block;margin:0 auto 12px auto;width:115px;max-width:120px;height:auto;" />
                <h1 class="brand-name">VC Cottages</h1>
                <div class="brand-tagline">Coonoor · The Nilgiris · 6,000 FT</div>
                <div class="gold-divider"></div>
              </td>
            </tr>
          </table>

          <!-- Main Body Content -->
          <div class="body-padding">
            ${contentHtml}

            <!-- Warm Signoff & Cottage Quote -->
            <div class="signoff-box">
              <p class="quote-text">&ldquo;A homely stay, peaceful vibes, relaxed moments amidst tea gardens &amp; mist.&rdquo;</p>
              <p class="signoff-author">Warm regards,</p>
              <p class="signoff-role">The VC Cottages Family &amp; Caretaking Team</p>
            </div>
          </div>

          <!-- Footer with Directions & Direct Contacts -->
          <table class="footer-table" role="presentation" width="100%" cellspacing="0" cellpadding="0">
            <tr>
              <td align="center">
                <p style="margin: 0 0 6px 0; color: #ffffff; font-weight: 600; letter-spacing: 0.5px;">VC Cottages</p>
                <p style="margin: 0 0 10px 0;">${COTTAGE.address}</p>
                <p style="margin: 0 0 12px 0;">
                  Phone: ${COTTAGE.phones
                    .map(
                      (p) =>
                        `<a href="tel:${p.replace(/\s/g, "")}" class="footer-link">${p}</a>`
                    )
                    .join(" &nbsp;·&nbsp; ")} &nbsp;·&nbsp;
                  Email: <a href="mailto:${COTTAGE.email}" class="footer-link">${COTTAGE.email}</a>
                </p>
                <p style="margin: 0;">
                  <a href="${whatsappUrl}" class="footer-link">💬 Chat on WhatsApp</a> &nbsp;·&nbsp;
                  <a href="${mapsUrl}" class="footer-link">📍 Google Maps Location</a> &nbsp;·&nbsp;
                  <a href="${BASE_URL}" class="footer-link">🌐 vccottages.com</a>
                </p>
              </td>
            </tr>
          </table>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

// ─── 1. Template: Booking Confirmation (New Booking Placed) ───
export async function sendBookingConfirmationEmail(params: {
  guestName: string;
  guestEmail: string;
  confirmationCode: string;
  mode: string;
  roomType?: string | null;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  totalAmount: number;
  amountPaid: number;
  amountDue: number;
  paymentPlan: string;
  paymentStatus: string;
}): Promise<boolean> {
  const stayType =
    params.mode.toUpperCase() === "ROOM"
      ? params.roomType || "Private Bedroom"
      : "The Entire Villa (5 Bedrooms)";

  const template = await getEffectiveTemplate("booking");
  const rendered = renderEmail(template, {
    guestName: params.guestName,
    guestEmail: params.guestEmail,
    confirmationCode: params.confirmationCode,
    stayType,
    roomType: params.roomType,
    checkIn: formatDateShort(params.checkIn),
    checkOut: formatDateShort(params.checkOut),
    nights: params.nights,
    guests: params.guests,
    totalAmount: formatINR(params.totalAmount),
    amountPaid: formatINR(params.amountPaid),
    amountDue: formatINR(params.amountDue),
    paymentPlan: params.paymentPlan === "ADVANCE" ? "25% Advance" : "Full",
    paymentStatus: params.paymentStatus === "VERIFIED" ? "Verified" : "Pending Verification",
  });

  return dispatchEmail({
    to: params.guestEmail,
    subject: rendered.subject,
    html: rendered.html,
  });
}

// ─── 2. Template: Payment Verified Receipt ───
export async function sendPaymentVerifiedEmail(params: {
  guestName: string;
  guestEmail: string;
  confirmationCode: string;
  mode: string;
  roomType?: string | null;
  checkIn: string;
  checkOut: string;
  amountPaid: number;
  amountDue: number;
}): Promise<boolean> {
  const stayType =
    params.mode.toUpperCase() === "ROOM"
      ? params.roomType || "Private Bedroom"
      : "The Entire Villa (5 Bedrooms)";

  const template = await getEffectiveTemplate("payment");
  const rendered = renderEmail(template, {
    guestName: params.guestName,
    guestEmail: params.guestEmail,
    confirmationCode: params.confirmationCode,
    stayType,
    roomType: params.roomType,
    checkIn: formatDateShort(params.checkIn),
    checkOut: formatDateShort(params.checkOut),
    amountPaid: formatINR(params.amountPaid),
    amountDue: formatINR(params.amountDue),
  });

  return dispatchEmail({
    to: params.guestEmail,
    subject: rendered.subject,
    html: rendered.html,
  });
}

// ─── 3. Template: Cancellation Notice with Reason ───
export async function sendCancellationEmail(params: {
  guestName: string;
  guestEmail: string;
  confirmationCode: string;
  mode: string;
  roomType?: string | null;
  checkIn: string;
  checkOut: string;
  cancellationReason?: string | null;
  totalAmount: number;
  amountPaid: number;
}): Promise<boolean> {
  const stayType =
    params.mode.toUpperCase() === "ROOM"
      ? params.roomType || "Private Bedroom"
      : "The Entire Villa (5 Bedrooms)";

  const template = await getEffectiveTemplate("cancellation");
  const rendered = renderEmail(template, {
    guestName: params.guestName,
    guestEmail: params.guestEmail,
    confirmationCode: params.confirmationCode,
    stayType,
    roomType: params.roomType,
    checkIn: formatDateShort(params.checkIn),
    checkOut: formatDateShort(params.checkOut),
    cancellationReason: params.cancellationReason || "Cancelled by host",
    totalAmount: formatINR(params.totalAmount),
    amountPaid: formatINR(params.amountPaid),
  });

  return dispatchEmail({
    to: params.guestEmail,
    subject: rendered.subject,
    html: rendered.html,
  });
}

// ─── 4. Template: Custom Host Announcement / Personal Message ───
export async function sendHostPersonalMessageEmail({
  guestName,
  guestEmail,
  subject,
  message,
  bookingCode,
}: {
  guestName: string;
  guestEmail: string;
  subject: string;
  message: string;
  bookingCode?: string | null;
}): Promise<boolean> {
  const whatsappUrl = whatsappLink("Hello VC Cottages!");

  const contentHtml = `
    <div style="margin-bottom: 6px;">
      <span class="greeting-pill">Message from VC Cottages</span>
    </div>
    <h2 class="salutation">Dear ${guestName},</h2>

    <div style="font-size: 15px; line-height: 1.7; color: #ede5d8; margin: 16px 0 24px; white-space: pre-wrap;">
      ${message}
    </div>

    ${bookingCode ? `
    <div class="card-box" style="padding: 14px 18px; margin: 18px 0;">
      <span style="font-size: 12px; color: #9aa89f;">Regarding Reservation Code: </span>
      <strong style="font-family: monospace; font-size: 14px; color: #fdf6e2;">${bookingCode}</strong>
    </div>
    ` : ""}

    <div style="text-align: center; margin: 28px 0 10px;">
      <a href="${whatsappUrl}" class="btn-primary">
        💬 Reply via WhatsApp
      </a>
    </div>
  `;

  const html = wrapLuxuryEmailTemplate({
    title: subject,
    preheader: `Update regarding your stay at VC Cottages.`,
    contentHtml,
  });

  return dispatchEmail({
    to: guestEmail,
    subject,
    html,
  });
}

// ─── 5. Template: Host Alert — New Booking Received ───
export async function sendHostNewBookingAlertEmail(params: {
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  confirmationCode: string;
  mode: string;
  roomType?: string | null;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  totalAmount: number;
  amountPaid: number;
  amountDue: number;
  paymentPlan: string;
  upiRef?: string | null;
  specialRequests?: string | null;
}): Promise<boolean> {
  const hostEmail = process.env.SMTP_USER || COTTAGE.email;
  const stayType =
    params.mode.toUpperCase() === "ROOM"
      ? params.roomType || "Private Bedroom"
      : "The Entire Villa (5 Bedrooms)";

  const template = await getEffectiveTemplate("host_alert_booking");
  const rendered = renderEmail(template, {
    guestName: params.guestName,
    guestEmail: params.guestEmail,
    guestPhone: params.guestPhone,
    confirmationCode: params.confirmationCode,
    stayType,
    roomType: params.roomType,
    checkIn: formatDateShort(params.checkIn),
    checkOut: formatDateShort(params.checkOut),
    nights: params.nights,
    guests: params.guests,
    totalAmount: formatINR(params.totalAmount),
    amountPaid: formatINR(params.amountPaid),
    amountDue: formatINR(params.amountDue),
    paymentPlan: params.paymentPlan === "ADVANCE" ? "25% Advance" : "Full",
    upiRef: params.upiRef || "Not provided",
    specialRequests: params.specialRequests || "None",
  });

  return dispatchEmail({
    to: hostEmail,
    subject: rendered.subject,
    html: rendered.html,
  });
}

// ─── 6. Template: Host Alert — New Contact Inquiry ───
export async function sendHostInquiryAlertEmail(params: {
  name: string;
  email: string;
  phone: string;
  message: string;
}): Promise<boolean> {
  const hostEmail = process.env.SMTP_USER || COTTAGE.email;
  const template = await getEffectiveTemplate("host_alert_inquiry");
  const rendered = renderEmail(template, {
    guestName: params.name,
    guestEmail: params.email,
    guestPhone: params.phone,
    message: params.message,
  });

  return dispatchEmail({
    to: hostEmail,
    subject: rendered.subject,
    html: rendered.html,
  });
}

// ─── 7. Template: Departure Thank You & Google Review Request ───
export async function sendCheckoutReviewEmail(params: {
  guestName: string;
  guestEmail: string;
  confirmationCode: string;
  mode: string;
  roomType?: string | null;
  checkIn: string;
  checkOut: string;
  reviewUrl?: string;
}): Promise<boolean> {
  const stayType =
    params.mode.toUpperCase() === "ROOM"
      ? params.roomType || "Private Bedroom"
      : "The Entire Villa (5 Bedrooms)";

  const template = await getEffectiveTemplate("checkout_review");
  const rendered = renderEmail(template, {
    guestName: params.guestName,
    guestEmail: params.guestEmail,
    confirmationCode: params.confirmationCode,
    stayType,
    roomType: params.roomType,
    checkIn: formatDateShort(params.checkIn),
    checkOut: formatDateShort(params.checkOut),
    reviewUrl:
      params.reviewUrl ||
      process.env.GOOGLE_REVIEW_URL ||
      process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ||
      (process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID
        ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID)}`
        : "https://www.google.com/maps/search/?api=1&query=VC+Cottages+Bengal+7+Acre+Coonoor"),
  });

  return dispatchEmail({
    to: params.guestEmail,
    subject: rendered.subject,
    html: rendered.html,
  });
}

// ─── Dispatch Engine (Transport with CID Logo Attachment) ───
export async function dispatchEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<boolean> {
  const transporter = createTransporter();

  if (!transporter) {
    console.log(`\n======================================================`);
    console.log(`[AUTO-MAIL SIMULATOR — SMTP NOT CONFIGURED]`);
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`From: ${SMTP_FROM}`);
    console.log(`======================================================\n`);
    return true;
  }

  try {
    const attachments = getLogoAttachment();
    const info = await transporter.sendMail({
      from: SMTP_FROM,
      to,
      subject,
      html,
      attachments,
    });
    console.log(`[AUTO-MAIL SENT] MessageId: ${info.messageId} to: ${to}`);
    return true;
  } catch (err) {
    console.error(`[AUTO-MAIL ERROR] Failed sending to ${to}:`, err);
    return false;
  }
}
