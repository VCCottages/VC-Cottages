import nodemailer from "nodemailer";
import path from "path";
import fs from "fs";
import { COTTAGE, formatINR, formatDateShort, whatsappLink } from "@/lib/cottage";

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
  const logoPath = path.join(process.cwd(), "public", "images", "vc-logo.png");
  if (fs.existsSync(logoPath)) {
    return [
      {
        filename: "vc-logo.png",
        path: logoPath,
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
                  Phone: <a href="tel:+919489392414" class="footer-link">+91 94893 92414</a> &nbsp;·&nbsp;
                  Email: <a href="mailto:${COTTAGE.email}" class="footer-link">${COTTAGE.email}</a>
                </p>
                <p style="margin: 0;">
                  <a href="${whatsappUrl}" class="footer-link">💬 Chat on WhatsApp</a> &nbsp;·&nbsp;
                  <a href="${mapsUrl}" class="footer-link">📍 Google Maps Location</a> &nbsp;·&nbsp;
                  <a href="https://vccottages.vercel.app" class="footer-link">🌐 vccottages.vercel.app</a>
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
export async function sendBookingConfirmationEmail({
  guestName,
  guestEmail,
  confirmationCode,
  mode,
  roomType,
  checkIn,
  checkOut,
  nights,
  guests,
  totalAmount,
  amountPaid,
  amountDue,
  paymentPlan,
  paymentStatus,
}: {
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
  const stayType = mode.toUpperCase() === "ROOM" ? (roomType || "Private Bedroom") : "The Entire Villa (5 Bedrooms)";
  const isPending = paymentStatus === "PENDING";
  const whatsappUrl = whatsappLink(`Hi VC Cottages! I just booked ${confirmationCode} (${formatDateShort(checkIn)} → ${formatDateShort(checkOut)}). Looking forward to staying!`);
  const mapsUrl = "https://www.google.com/maps/search/?api=1&query=11.342329,76.761467";

  const contentHtml = `
    <div style="margin-bottom: 6px;">
      <span class="greeting-pill">Vanakkam &amp; Greetings from Coonoor</span>
    </div>
    <h2 class="salutation">Dear ${guestName},</h2>

    <p class="lead-paragraph">
      We are delighted to receive your booking for <strong>${stayType}</strong>. Your mountain escape is in good hands — our team at Bengal 7 Acre is already preparing for your arrival.
    </p>

    <!-- Reservation Card -->
    <div class="card-box">
      <div class="code-banner">
        <p class="code-label">Booking Confirmation Code</p>
        <p class="code-value">${confirmationCode}</p>
      </div>

      <table width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td class="detail-row detail-label">Stay Type</td>
          <td class="detail-row detail-value">${stayType}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Check-in</td>
          <td class="detail-row detail-value">${formatDateShort(checkIn)} <span style="font-size:12px;font-weight:normal;color:#9aa89f;">(from 1:00 PM)</span></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Check-out</td>
          <td class="detail-row detail-value">${formatDateShort(checkOut)} <span style="font-size:12px;font-weight:normal;color:#9aa89f;">(by 11:00 AM)</span></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Duration &amp; Party</td>
          <td class="detail-row detail-value">${nights} Night${nights > 1 ? "s" : ""} &nbsp;·&nbsp; ${guests} Guest${guests > 1 ? "s" : ""}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Total Amount</td>
          <td class="detail-row detail-value" style="font-size: 15px; color: #fdf6e2;">${formatINR(totalAmount)}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Amount Paid (${paymentPlan === "ADVANCE" ? "25% Advance" : "Full"})</td>
          <td class="detail-row detail-value" style="color: #4ade80;">${formatINR(amountPaid)}</td>
        </tr>
        ${amountDue > 0 ? `
        <tr>
          <td class="detail-row detail-label">Balance Payable at Check-in</td>
          <td class="detail-row detail-value" style="color: #f87171; font-size: 15px;">${formatINR(amountDue)}</td>
        </tr>
        ` : ""}
        <tr>
          <td class="detail-row detail-label">Status</td>
          <td class="detail-row detail-value">
            <span class="badge-status ${isPending ? "badge-pending" : "badge-confirmed"}">
              ${isPending ? "Payment Pending Verification" : "Confirmed"}
            </span>
          </td>
        </tr>
      </table>
    </div>

    ${isPending ? `
    <div style="background-color: #261c0c; border: 1px solid #694a15; border-radius: 10px; padding: 14px 16px; margin: 18px 0; font-size: 13px; color: #fcd34d; line-height: 1.5;">
      <strong>UPI Payment Verification:</strong> Our reception checks UPI transfers manually. Once verified, you will receive an updated confirmation receipt.
    </div>
    ` : ""}

    <!-- Complimentary Amenities Card -->
    <div class="perks-grid">
      <p style="margin: 0 0 10px 0; font-weight: 700; color: #d4af37; font-size: 13px; text-transform: uppercase; letter-spacing: 0.8px;">
        Included With Your Stay:
      </p>
      <div class="perk-item">☕ <strong>Hot Nilgiris Breakfast</strong> — Fresh homemade breakfast served every morning.</div>
      <div class="perk-item">🔥 <strong>Campfire &amp; Sunset Deck</strong> — 360° valley viewpoints and evening bonfires.</div>
      <div class="perk-item">📶 <strong>Fast Wi-Fi &amp; Free Parking</strong> — Secure step-free parking inside property gates.</div>
      <div class="perk-item">🚕 <strong>Local Travel Assistance</strong> — Free Coonoor station pickup; Coimbatore cab on request.</div>
    </div>

    <!-- Actions -->
    <div style="text-align: center; margin: 28px 0 10px;">
      <a href="${whatsappUrl}" class="btn-primary">
        💬 Message Host on WhatsApp
      </a>
      <a href="${mapsUrl}" class="btn-secondary">
        📍 Get Directions
      </a>
    </div>
  `;

  const html = wrapLuxuryEmailTemplate({
    title: `Reservation Received — VC Cottages (${confirmationCode})`,
    preheader: `Vanakkam ${guestName}! Your booking ${confirmationCode} for ${stayType} has been received.`,
    contentHtml,
  });

  return dispatchEmail({
    to: guestEmail,
    subject: `Booking Confirmation — VC Cottages (${confirmationCode})`,
    html,
  });
}

// ─── 2. Template: Payment Verified Receipt ───
export async function sendPaymentVerifiedEmail({
  guestName,
  guestEmail,
  confirmationCode,
  mode,
  roomType,
  checkIn,
  checkOut,
  amountPaid,
  amountDue,
}: {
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
  const stayType = mode.toUpperCase() === "ROOM" ? (roomType || "Private Bedroom") : "The Entire Villa";
  const whatsappUrl = whatsappLink(`Hi VC Cottages! Checking on my verified booking ${confirmationCode}.`);

  const contentHtml = `
    <div style="margin-bottom: 6px;">
      <span class="greeting-pill" style="background-color: #0f2b1d; border-color: #165b38; color: #6ee7b7;">Payment Verified &amp; Confirmed</span>
    </div>
    <h2 class="salutation">Dear ${guestName},</h2>

    <p class="lead-paragraph">
      Wonderful news! We have verified your payment of <strong>${formatINR(amountPaid)}</strong> for reservation <strong>${confirmationCode}</strong>. Your stay at VC Cottages is officially secured.
    </p>

    <!-- Verified Payment Card -->
    <div class="card-box">
      <div class="code-banner" style="border-color: #059669; background-color: #0f241a;">
        <p class="code-label" style="color: #34d399;">Booking Reference</p>
        <p class="code-value" style="color: #6ee7b7;">${confirmationCode}</p>
      </div>

      <table width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td class="detail-row detail-label">Stay Type</td>
          <td class="detail-row detail-value">${stayType}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Check-in</td>
          <td class="detail-row detail-value">${formatDateShort(checkIn)} <span style="font-size:12px;font-weight:normal;color:#9aa89f;">(1:00 PM)</span></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Check-out</td>
          <td class="detail-row detail-value">${formatDateShort(checkOut)} <span style="font-size:12px;font-weight:normal;color:#9aa89f;">(11:00 AM)</span></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Amount Paid</td>
          <td class="detail-row detail-value" style="color: #4ade80; font-size: 15px;">${formatINR(amountPaid)} (Verified)</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Balance Due at Check-in</td>
          <td class="detail-row detail-value" style="${amountDue > 0 ? "color: #f87171;" : "color: #4ade80;"}">
            ${amountDue > 0 ? formatINR(amountDue) : "₹0 (Paid in Full)"}
          </td>
        </tr>
      </table>
    </div>

    <p style="font-size: 14.5px; line-height: 1.65; color: #d6ded8;">
      The kettle will be on and the fireplace ready when you arrive in the hills. If you need assistance with transportation, early check-in, or food preferences, message our team anytime.
    </p>

    <div style="text-align: center; margin: 28px 0 10px;">
      <a href="${whatsappUrl}" class="btn-primary">
        💬 Connect with Host on WhatsApp
      </a>
    </div>
  `;

  const html = wrapLuxuryEmailTemplate({
    title: `Payment Verified — VC Cottages (${confirmationCode})`,
    preheader: `Thank you ${guestName}! Your payment of ${formatINR(amountPaid)} for booking ${confirmationCode} has been verified.`,
    contentHtml,
  });

  return dispatchEmail({
    to: guestEmail,
    subject: `Payment Verified — VC Cottages (${confirmationCode})`,
    html,
  });
}

// ─── 3. Template: Cancellation Notice with Reason ───
export async function sendCancellationEmail({
  guestName,
  guestEmail,
  confirmationCode,
  mode,
  roomType,
  checkIn,
  checkOut,
  cancellationReason,
  totalAmount,
  amountPaid,
}: {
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
  const stayType = mode.toUpperCase() === "ROOM" ? (roomType || "Private Bedroom") : "The Entire Villa";
  const reasonText = cancellationReason || "Reservation cancelled by the property host.";
  const whatsappUrl = whatsappLink(`Hi VC Cottages! Inquiry regarding cancelled reservation ${confirmationCode} (${formatDateShort(checkIn)} → ${formatDateShort(checkOut)}).`);

  const contentHtml = `
    <div style="margin-bottom: 6px;">
      <span class="greeting-pill" style="background-color: #2e0f0f; border-color: #6b1e1e; color: #fca5a5;">Reservation Cancelled</span>
    </div>
    <h2 class="salutation">Dear ${guestName},</h2>

    <p class="lead-paragraph">
      We are writing to notify you that your reservation with reference <strong>${confirmationCode}</strong> at VC Cottages has been cancelled.
    </p>

    <!-- Reason Box -->
    <div class="reason-card">
      <div style="font-size: 11px; font-weight: 700; color: #f87171; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 5px;">
        Reason for Cancellation:
      </div>
      <p style="font-size: 14.5px; font-weight: 600; color: #fca5a5; margin: 0; line-height: 1.5;">
        ${reasonText}
      </p>
    </div>

    <!-- Booking Summary Card -->
    <div class="card-box">
      <table width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td class="detail-row detail-label">Confirmation Code</td>
          <td class="detail-row detail-value" style="font-family: monospace;">${confirmationCode}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Stay Type</td>
          <td class="detail-row detail-value">${stayType}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Original Dates</td>
          <td class="detail-row detail-value">${formatDateShort(checkIn)} &rarr; ${formatDateShort(checkOut)}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Total Amount</td>
          <td class="detail-row detail-value">${formatINR(totalAmount)}</td>
        </tr>
        ${amountPaid > 0 ? `
        <tr>
          <td class="detail-row detail-label">Amount Paid Online</td>
          <td class="detail-row detail-value" style="color: #f87171; font-weight: 700;">${formatINR(amountPaid)}</td>
        </tr>
        ` : ""}
      </table>
    </div>

    ${amountPaid > 0 ? `
    <div style="background-color: #261c0c; border: 1px solid #694a15; border-radius: 10px; padding: 14px 16px; margin: 18px 0; font-size: 13px; color: #fcd34d; line-height: 1.5;">
      <strong>Advance Payment Refund:</strong> If you made an online advance payment of <strong>${formatINR(amountPaid)}</strong>, our management team is processing your refund according to our policy. Please tap below to share your UPI / account details with Reception.
    </div>
    ` : ""}

    <p style="font-size: 14.5px; line-height: 1.65; color: #d6ded8;">
      If you did not request this cancellation, or if you would like to reschedule for different dates in Coonoor, our host is available to assist you.
    </p>

    <div style="text-align: center; margin: 28px 0 10px;">
      <a href="${whatsappUrl}" class="btn-primary">
        💬 Chat with Host on WhatsApp
      </a>
    </div>
  `;

  const html = wrapLuxuryEmailTemplate({
    title: `Booking Cancellation — VC Cottages (${confirmationCode})`,
    preheader: `Booking ${confirmationCode} at VC Cottages has been cancelled. Reason: ${reasonText}`,
    contentHtml,
  });

  return dispatchEmail({
    to: guestEmail,
    subject: `Booking Cancellation — VC Cottages (${confirmationCode})`,
    html,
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
export async function sendHostNewBookingAlertEmail({
  guestName,
  guestEmail,
  guestPhone,
  confirmationCode,
  mode,
  roomType,
  checkIn,
  checkOut,
  nights,
  guests,
  totalAmount,
  amountPaid,
  amountDue,
  paymentPlan,
  upiRef,
  specialRequests,
}: {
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
  const stayType = mode.toUpperCase() === "ROOM" ? (roomType || "Private Bedroom") : "The Entire Villa (5 Bedrooms)";
  const hostEmail = process.env.SMTP_USER || COTTAGE.email;
  const guestCleanPhone = guestPhone.replace(/[^\d]/g, "");
  const guestWhatsAppUrl = guestCleanPhone.length >= 10
    ? `https://wa.me/${guestCleanPhone.startsWith("91") ? guestCleanPhone : `91${guestCleanPhone}`}?text=${encodeURIComponent(`Vanakkam ${guestName}! Thank you for booking ${stayType} at VC Cottages (Ref: ${confirmationCode}). We are delighted to host you.`)}`
    : `tel:${guestPhone}`;
  const adminUrl = "https://vccottages.vercel.app/#/admin";

  const contentHtml = `
    <div style="margin-bottom: 6px;">
      <span class="greeting-pill" style="background-color: #0f2b1d; border-color: #165b38; color: #6ee7b7;">🛎️ Host Alert: New Booking Placed</span>
    </div>
    <h2 class="salutation">New Reservation: ${confirmationCode}</h2>

    <p class="lead-paragraph">
      A new guest reservation has been placed on the website. Please review the details and verify the UPI transfer in the bank account.
    </p>

    <!-- Reservation Card -->
    <div class="card-box">
      <div class="code-banner">
        <p class="code-label">Booking Code</p>
        <p class="code-value">${confirmationCode}</p>
      </div>

      <table width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td class="detail-row detail-label">Guest Name</td>
          <td class="detail-row detail-value">${guestName}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Phone</td>
          <td class="detail-row detail-value"><a href="tel:${guestPhone}" style="color: #f3cf7a; text-decoration: none; font-weight: bold;">${guestPhone}</a></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Email</td>
          <td class="detail-row detail-value"><a href="mailto:${guestEmail}" style="color: #ced7d0; text-decoration: none;">${guestEmail}</a></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Stay Type</td>
          <td class="detail-row detail-value">${stayType}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Dates</td>
          <td class="detail-row detail-value">${formatDateShort(checkIn)} &rarr; ${formatDateShort(checkOut)} (${nights} Night${nights > 1 ? "s" : ""})</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Guests</td>
          <td class="detail-row detail-value">${guests} Guest${guests > 1 ? "s" : ""}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Total Amount</td>
          <td class="detail-row detail-value" style="font-size: 15px; color: #fdf6e2;">${formatINR(totalAmount)}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Paid Online (${paymentPlan === "ADVANCE" ? "25% Advance" : "Full"})</td>
          <td class="detail-row detail-value" style="color: #4ade80; font-size: 15px;">${formatINR(amountPaid)}</td>
        </tr>
        ${amountDue > 0 ? `
        <tr>
          <td class="detail-row detail-label">Balance Due at Check-in</td>
          <td class="detail-row detail-value" style="color: #f87171;">${formatINR(amountDue)}</td>
        </tr>
        ` : ""}
        ${upiRef ? `
        <tr>
          <td class="detail-row detail-label">UPI Reference (UTR)</td>
          <td class="detail-row detail-value" style="font-family: monospace; font-weight: bold; color: #f3cf7a;">${upiRef}</td>
        </tr>
        ` : ""}
        ${specialRequests ? `
        <tr>
          <td class="detail-row detail-label">Special Requests</td>
          <td class="detail-row detail-value" style="font-size: 13px; font-weight: normal; color: #ced7d0;">${specialRequests}</td>
        </tr>
        ` : ""}
      </table>
    </div>

    <!-- Actions -->
    <div style="text-align: center; margin: 28px 0 10px;">
      <a href="${guestWhatsAppUrl}" class="btn-primary" style="margin-right: 8px;">
        💬 Message Guest on WhatsApp
      </a>
      <a href="${adminUrl}" class="btn-secondary">
        🔐 Open Host Admin
      </a>
    </div>
  `;

  const html = wrapLuxuryEmailTemplate({
    title: `🛎️ New Booking: ${confirmationCode} — ${guestName}`,
    preheader: `New booking ${confirmationCode} received for ${stayType} from ${guestName} (${formatDateShort(checkIn)} → ${formatDateShort(checkOut)}).`,
    contentHtml,
  });

  return dispatchEmail({
    to: hostEmail,
    subject: `🛎️ New Booking Alert: ${confirmationCode} — ${guestName} (${formatDateShort(checkIn)} → ${formatDateShort(checkOut)})`,
    html,
  });
}

// ─── 6. Template: Host Alert — New Contact Inquiry ───
export async function sendHostInquiryAlertEmail({
  name,
  email,
  phone,
  message,
}: {
  name: string;
  email: string;
  phone: string;
  message: string;
}): Promise<boolean> {
  const hostEmail = process.env.SMTP_USER || COTTAGE.email;
  const cleanPhone = phone.replace(/[^\d]/g, "");
  const guestWhatsAppUrl = cleanPhone.length >= 10
    ? `https://wa.me/${cleanPhone.startsWith("91") ? cleanPhone : `91${cleanPhone}`}?text=${encodeURIComponent(`Hello ${name}! Thank you for contacting VC Cottages Coonoor. How can we assist you?`)}`
    : `tel:${phone}`;

  const contentHtml = `
    <div style="margin-bottom: 6px;">
      <span class="greeting-pill" style="background-color: #2b1d06; border-color: #6e4c10; color: #fcd34d;">📬 Host Alert: New Website Inquiry</span>
    </div>
    <h2 class="salutation">New Inquiry from ${name}</h2>

    <p class="lead-paragraph">
      A visitor submitted an inquiry through the VC Cottages website contact form.
    </p>

    <!-- Details Card -->
    <div class="card-box">
      <table width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td class="detail-row detail-label">Sender Name</td>
          <td class="detail-row detail-value">${name}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Phone</td>
          <td class="detail-row detail-value"><a href="tel:${phone}" style="color: #f3cf7a; text-decoration: none; font-weight: bold;">${phone}</a></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Email</td>
          <td class="detail-row detail-value"><a href="mailto:${email}" style="color: #ced7d0; text-decoration: none;">${email}</a></td>
        </tr>
      </table>

      <div style="margin-top: 16px; padding: 14px; background-color: #121814; border-radius: 8px; border: 1px solid #3d3118;">
        <p style="margin: 0 0 6px 0; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #caa23c; letter-spacing: 1px;">Message:</p>
        <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #ede5d8; white-space: pre-wrap;">${message}</p>
      </div>
    </div>

    <!-- Actions -->
    <div style="text-align: center; margin: 28px 0 10px;">
      <a href="${guestWhatsAppUrl}" class="btn-primary" style="margin-right: 8px;">
        💬 Reply on WhatsApp
      </a>
      <a href="mailto:${email}?subject=${encodeURIComponent("Re: Inquiry regarding VC Cottages stay")}" class="btn-secondary">
        ✉️ Reply via Email
      </a>
    </div>
  `;

  const html = wrapLuxuryEmailTemplate({
    title: `📬 New Website Inquiry from ${name}`,
    preheader: `New inquiry received from ${name}: "${message.slice(0, 100)}..."`,
    contentHtml,
  });

  return dispatchEmail({
    to: hostEmail,
    subject: `📬 New Website Inquiry from ${name} (${phone || email})`,
    html,
  });
}

// ─── 7. Template: Departure Thank You & Google Review Request ───
export async function sendCheckoutReviewEmail({
  guestName,
  guestEmail,
  confirmationCode,
  mode,
  roomType,
  checkIn,
  checkOut,
  reviewUrl,
}: {
  guestName: string;
  guestEmail: string;
  confirmationCode: string;
  mode: string;
  roomType?: string | null;
  checkIn: string;
  checkOut: string;
  reviewUrl?: string;
}): Promise<boolean> {
  const stayType = mode.toUpperCase() === "ROOM" ? (roomType || "Private Bedroom") : "The Entire Villa (5 Bedrooms)";
  const googleReviewLink =
    reviewUrl ||
    process.env.GOOGLE_REVIEW_URL ||
    process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ||
    "https://www.google.com/maps/search/?api=1&query=VC+Cottages+Bengal+7+Acre+Coonoor";

  const feedbackWhatsAppUrl = whatsappLink(
    `Vanakkam VC Cottages! Here is my feedback regarding our stay (${confirmationCode}): `
  );

  const contentHtml = `
    <div style="margin-bottom: 6px;">
      <span class="greeting-pill" style="background-color: #211c11; border-color: #6e501b; color: #f5c862;">🌿 Thank You For Visiting VC Cottages</span>
    </div>
    <h2 class="salutation">Vanakkam ${guestName},</h2>

    <p class="lead-paragraph">
      We want to extend our heartfelt gratitude for choosing <strong>VC Cottages</strong> for your Nilgiris getaway. It was an absolute pleasure hosting you and your group.
    </p>

    <p style="font-size: 14.5px; line-height: 1.65; color: #d6ded8; margin-bottom: 20px;">
      We hope you returned home safely with wonderful memories of the crisp mountain air, rolling evening mist over the tea gardens, hot homemade breakfasts, and peaceful nights by the campfire.
    </p>

    <!-- Stay Summary Mini Card -->
    <div class="card-box" style="padding: 16px 20px; margin: 18px 0; background-color: #1a231d; border: 1px solid #3d3118;">
      <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #d4af37; font-weight: 700; margin-bottom: 8px;">
        Your Stay Reference
      </div>
      <table width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td style="font-size: 13.5px; color: #9aa89f; padding: 4px 0;">Booking Code</td>
          <td style="font-size: 13.5px; font-weight: 700; color: #fdf6e2; text-align: right; font-family: monospace;">${confirmationCode}</td>
        </tr>
        <tr>
          <td style="font-size: 13.5px; color: #9aa89f; padding: 4px 0;">Accommodation</td>
          <td style="font-size: 13.5px; font-weight: 600; color: #fdf6e2; text-align: right;">${stayType}</td>
        </tr>
        <tr>
          <td style="font-size: 13.5px; color: #9aa89f; padding: 4px 0;">Dates</td>
          <td style="font-size: 13.5px; font-weight: 600; color: #fdf6e2; text-align: right;">${formatDateShort(checkIn)} &rarr; ${formatDateShort(checkOut)}</td>
        </tr>
      </table>
    </div>

    <!-- Review Request Showcase Card (Dark + Royal Gold) -->
    <div style="background: linear-gradient(145deg, #090e0b 0%, #151e18 55%, #241c0e 100%); border: 1px solid #5e461b; border-radius: 16px; padding: 28px 22px; text-align: center; color: #ffffff; margin: 26px 0; box-shadow: 0 8px 24px rgba(0,0,0,0.5);">
      <div style="font-size: 26px; margin-bottom: 8px;">⭐⭐⭐⭐⭐</div>
      <h3 style="font-family: 'Georgia', serif; font-size: 21px; font-weight: 700; margin: 0 0 10px; color: #ffffff; letter-spacing: 0.5px;">
        Could you share a quick review on Google?
      </h3>
      <p style="font-size: 14px; line-height: 1.65; color: #d6ded8; max-width: 440px; margin: 0 auto 22px;">
        As a small family-run homestay in the Nilgiris, your review makes an incredible difference in helping future travelers discover our peaceful cottage. It takes less than 60 seconds!
      </p>

      <a href="${googleReviewLink}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: linear-gradient(135deg, #d4af37 0%, #b8860b 50%, #946508 100%); color: #120e06 !important; font-weight: 700; font-size: 14px; padding: 13px 34px; border-radius: 30px; text-decoration: none; box-shadow: 0 4px 16px rgba(212,175,55,0.35); letter-spacing: 0.3px; border: 1px solid #f6d274;">
        ⭐ Write a 5-Star Review on Google
      </a>
    </div>

    <!-- Return Guest Privilege Perk -->
    <div style="background-color: #1a201a; border: 1px dashed #947128; border-radius: 12px; padding: 18px 20px; margin: 24px 0;">
      <p style="margin: 0 0 6px 0; font-size: 13.5px; font-weight: 700; color: #d4af37;">
        🎁 Return Guest Privilege
      </p>
      <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #ced7d0;">
        Planning your next trip to Coonoor or Ooty? Message us directly on WhatsApp before booking to enjoy returning guest discounts and a complimentary evening bonfire!
      </p>
    </div>

    <!-- Direct WhatsApp Feedback Button -->
    <div style="text-align: center; margin: 26px 0 10px;">
      <a href="${feedbackWhatsAppUrl}" class="btn-secondary" style="margin-left: 0;">
        💬 Have Suggestions? Message Host on WhatsApp
      </a>
    </div>
  `;

  const html = wrapLuxuryEmailTemplate({
    title: `Thank you for staying at VC Cottages! 🌿 (${confirmationCode})`,
    preheader: `Vanakkam ${guestName}! Thank you for choosing VC Cottages on Bengal 7 Acre, Coonoor. We would love your feedback!`,
    contentHtml,
  });

  return dispatchEmail({
    to: guestEmail,
    subject: `Thank you for staying at VC Cottages! 🌿 (${confirmationCode})`,
    html,
  });
}

// ─── Dispatch Engine (Transport with CID Logo Attachment) ───
async function dispatchEmail({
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
