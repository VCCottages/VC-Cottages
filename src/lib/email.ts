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

// ─── Luxury HTML Email Master Template ───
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
    body { margin: 0; padding: 0; background-color: #f5f2ea; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; color: #222e26; }
    table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    td { padding: 0; }
    img { border: 0; outline: none; text-decoration: none; display: block; }
    .container { width: 100%; max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #e5dcce; box-shadow: 0 4px 20px rgba(0,0,0,0.06); }
    .header-table { width: 100%; background: linear-gradient(145deg, #0d2217 0%, #153825 60%, #1c4a32 100%); padding: 36px 24px 30px; text-align: center; }
    .brand-crest { margin: 0 auto 12px auto; width: 110px; max-width: 120px; height: auto; }
    .brand-name { font-family: 'Georgia', serif; font-size: 24px; font-weight: 700; color: #ffffff; letter-spacing: 1.5px; margin: 0; text-transform: uppercase; }
    .brand-tagline { color: #d4af37; font-size: 11px; text-transform: uppercase; letter-spacing: 2.5px; margin-top: 6px; font-weight: 600; }
    .gold-divider { height: 2px; width: 60px; background: linear-gradient(90deg, transparent, #d4af37, transparent); margin: 16px auto 0; }
    .body-padding { padding: 32px 32px 28px; }
    .greeting-pill { display: inline-block; background-color: #f7f3e8; border: 1px solid #ebd9b5; color: #8e651e; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px; }
    .salutation { font-family: 'Georgia', serif; font-size: 22px; font-weight: 700; color: #142a1d; margin: 0 0 14px; }
    .lead-paragraph { font-size: 15px; line-height: 1.65; color: #47544a; margin: 0 0 22px; }
    .card-box { background-color: #faf7f2; border: 1px solid #e8dfce; border-radius: 14px; padding: 22px; margin: 24px 0; }
    .code-banner { background: #ffffff; border: 1px dashed #c4a24d; border-radius: 10px; padding: 12px 16px; text-align: center; margin-bottom: 18px; }
    .code-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #786249; font-weight: 600; margin: 0 0 4px; }
    .code-value { font-family: 'Courier New', Courier, monospace; font-size: 20px; font-weight: 700; color: #142a1d; letter-spacing: 1px; margin: 0; }
    .detail-row { width: 100%; border-bottom: 1px solid #ece4d5; padding: 8px 0; font-size: 14px; }
    .detail-row:last-child { border-bottom: none; }
    .detail-label { color: #647167; width: 40%; vertical-align: top; }
    .detail-value { font-weight: 600; color: #142a1d; text-align: right; width: 60%; vertical-align: top; }
    .badge-status { display: inline-block; padding: 5px 14px; border-radius: 20px; font-size: 12px; font-weight: 700; }
    .badge-confirmed { background-color: #d1fae5; color: #065f46; }
    .badge-pending { background-color: #fef3c7; color: #92400e; }
    .badge-cancelled { background-color: #fee2e2; color: #991b1b; }
    .reason-card { background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 12px; padding: 18px; margin: 22px 0; }
    .perks-grid { background-color: #ffffff; border: 1px solid #e8dfce; border-radius: 12px; padding: 18px; margin: 24px 0; }
    .perk-item { font-size: 13px; color: #374151; padding: 4px 0; line-height: 1.5; }
    .btn-primary { display: inline-block; background: #b54728; color: #ffffff !important; padding: 13px 30px; border-radius: 30px; text-decoration: none; font-size: 14px; font-weight: 600; box-shadow: 0 2px 8px rgba(181, 71, 40, 0.25); text-align: center; }
    .btn-secondary { display: inline-block; background: #ffffff; color: #142a1d !important; border: 1px solid #d4af37; padding: 12px 24px; border-radius: 30px; text-decoration: none; font-size: 13px; font-weight: 600; text-align: center; margin-left: 8px; }
    .signoff-box { margin-top: 32px; border-top: 1px solid #e8dfce; padding-top: 20px; }
    .quote-text { font-family: 'Georgia', serif; font-style: italic; color: #69786d; font-size: 14px; line-height: 1.5; margin: 0 0 10px; }
    .signoff-author { font-size: 14px; font-weight: 700; color: #142a1d; margin: 0; }
    .signoff-role { font-size: 12px; color: #87693d; margin: 2px 0 0; }
    .footer-table { width: 100%; background-color: #0d2217; padding: 28px 24px; text-align: center; color: #9ab0a2; font-size: 12px; line-height: 1.7; }
    .footer-link { color: #d4af37; text-decoration: none; }
  </style>
</head>
<body>
  <!-- Preheader text hidden in body -->
  <div style="display:none;font-size:1px;color:#333;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">
    ${preheader}
  </div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding: 24px 10px;">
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
                <p style="margin: 0 0 6px 0; color: #ffffff; font-weight: 600;">VC Cottages</p>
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
      We are delighted to receive your booking for <strong>${stayType}</strong>. Your mountain escape is in good hands — our team at Bengal 7 Acre is already preparing for your stay.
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
          <td class="detail-row detail-value">${formatDateShort(checkIn)} <span style="font-size:12px;font-weight:normal;color:#647167;">(from 1:00 PM)</span></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Check-out</td>
          <td class="detail-row detail-value">${formatDateShort(checkOut)} <span style="font-size:12px;font-weight:normal;color:#647167;">(by 11:00 AM)</span></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Duration &amp; Party</td>
          <td class="detail-row detail-value">${nights} Night${nights > 1 ? "s" : ""} &nbsp;·&nbsp; ${guests} Guest${guests > 1 ? "s" : ""}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Total Amount</td>
          <td class="detail-row detail-value" style="font-size: 15px;">${formatINR(totalAmount)}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Amount Paid (${paymentPlan === "ADVANCE" ? "25% Advance" : "Full"})</td>
          <td class="detail-row detail-value" style="color: #065f46;">${formatINR(amountPaid)}</td>
        </tr>
        ${amountDue > 0 ? `
        <tr>
          <td class="detail-row detail-label">Balance Payable at Check-in</td>
          <td class="detail-row detail-value" style="color: #b54728; font-size: 15px;">${formatINR(amountDue)}</td>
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
    <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 14px 16px; margin: 18px 0; font-size: 13px; color: #854d0e; line-height: 1.5;">
      <strong>UPI Payment Verification:</strong> Our reception checks UPI transfers manually. Once verified, you will receive an updated confirmation receipt.
    </div>
    ` : ""}

    <!-- Complimentary Amenities Card -->
    <div class="perks-grid">
      <p style="margin: 0 0 10px 0; font-weight: 700; color: #142a1d; font-size: 13px; text-transform: uppercase; letter-spacing: 0.8px;">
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
      <span class="greeting-pill" style="background-color: #d1fae5; border-color: #a7f3d0; color: #065f46;">Payment Verified &amp; Confirmed</span>
    </div>
    <h2 class="salutation">Dear ${guestName},</h2>

    <p class="lead-paragraph">
      Wonderful news! We have verified your payment of <strong>${formatINR(amountPaid)}</strong> for reservation <strong>${confirmationCode}</strong>. Your stay at VC Cottages is officially secured.
    </p>

    <!-- Verified Payment Card -->
    <div class="card-box">
      <div class="code-banner" style="border-color: #10b981; background-color: #f0fdf4;">
        <p class="code-label" style="color: #065f46;">Booking Reference</p>
        <p class="code-value" style="color: #047857;">${confirmationCode}</p>
      </div>

      <table width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td class="detail-row detail-label">Stay Type</td>
          <td class="detail-row detail-value">${stayType}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Check-in</td>
          <td class="detail-row detail-value">${formatDateShort(checkIn)} <span style="font-size:12px;font-weight:normal;color:#647167;">(1:00 PM)</span></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Check-out</td>
          <td class="detail-row detail-value">${formatDateShort(checkOut)} <span style="font-size:12px;font-weight:normal;color:#647167;">(11:00 AM)</span></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Amount Paid</td>
          <td class="detail-row detail-value" style="color: #065f46; font-size: 15px;">${formatINR(amountPaid)} (Verified)</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Balance Due at Check-in</td>
          <td class="detail-row detail-value" style="${amountDue > 0 ? "color: #b54728;" : "color: #065f46;"}">
            ${amountDue > 0 ? formatINR(amountDue) : "₹0 (Paid in Full)"}
          </td>
        </tr>
      </table>
    </div>

    <p style="font-size: 14px; line-height: 1.6; color: #47544a;">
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
      <span class="greeting-pill" style="background-color: #fee2e2; border-color: #fca5a5; color: #991b1b;">Reservation Cancelled</span>
    </div>
    <h2 class="salutation">Dear ${guestName},</h2>

    <p class="lead-paragraph">
      We are writing to notify you that your reservation with reference <strong>${confirmationCode}</strong> at VC Cottages has been cancelled.
    </p>

    <!-- Reason Box -->
    <div class="reason-card">
      <div style="font-size: 11px; font-weight: 700; color: #991b1b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">
        Reason for Cancellation:
      </div>
      <p style="font-size: 14px; font-weight: 600; color: #7f1d1d; margin: 0; line-height: 1.5;">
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
          <td class="detail-row detail-value" style="color: #b54728; font-weight: 700;">${formatINR(amountPaid)}</td>
        </tr>
        ` : ""}
      </table>
    </div>

    ${amountPaid > 0 ? `
    <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 14px 16px; margin: 18px 0; font-size: 13px; color: #854d0e; line-height: 1.5;">
      <strong>Advance Payment Refund:</strong> If you made an online advance payment of <strong>${formatINR(amountPaid)}</strong>, our management team is processing your refund according to our policy. Please tap below to share your UPI / account details with Reception.
    </div>
    ` : ""}

    <p style="font-size: 14px; line-height: 1.6; color: #47544a;">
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

    <div style="font-size: 15px; line-height: 1.7; color: #374151; margin: 16px 0 24px; white-space: pre-wrap;">
      ${message}
    </div>

    ${bookingCode ? `
    <div class="card-box" style="padding: 14px 18px; margin: 18px 0;">
      <span style="font-size: 12px; color: #647167;">Regarding Reservation Code: </span>
      <strong style="font-family: monospace; font-size: 14px; color: #142a1d;">${bookingCode}</strong>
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
      <span class="greeting-pill" style="background-color: #d1fae5; border-color: #a7f3d0; color: #065f46;">🛎️ Host Alert: New Booking Placed</span>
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
          <td class="detail-row detail-value"><a href="tel:${guestPhone}" style="color: #142a1d; text-decoration: none; font-weight: bold;">${guestPhone}</a></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Email</td>
          <td class="detail-row detail-value"><a href="mailto:${guestEmail}" style="color: #647167; text-decoration: none;">${guestEmail}</a></td>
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
          <td class="detail-row detail-value" style="font-size: 15px;">${formatINR(totalAmount)}</td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Paid Online (${paymentPlan === "ADVANCE" ? "25% Advance" : "Full"})</td>
          <td class="detail-row detail-value" style="color: #065f46; font-size: 15px;">${formatINR(amountPaid)}</td>
        </tr>
        ${amountDue > 0 ? `
        <tr>
          <td class="detail-row detail-label">Balance Due at Check-in</td>
          <td class="detail-row detail-value" style="color: #b54728;">${formatINR(amountDue)}</td>
        </tr>
        ` : ""}
        ${upiRef ? `
        <tr>
          <td class="detail-row detail-label">UPI Reference (UTR)</td>
          <td class="detail-row detail-value" style="font-family: monospace; font-weight: bold; color: #142a1d;">${upiRef}</td>
        </tr>
        ` : ""}
        ${specialRequests ? `
        <tr>
          <td class="detail-row detail-label">Special Requests</td>
          <td class="detail-row detail-value" style="font-size: 13px; font-weight: normal;">${specialRequests}</td>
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
      <span class="greeting-pill" style="background-color: #fef3c7; border-color: #fde68a; color: #92400e;">📬 Host Alert: New Website Inquiry</span>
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
          <td class="detail-row detail-value"><a href="tel:${phone}" style="color: #142a1d; text-decoration: none; font-weight: bold;">${phone}</a></td>
        </tr>
        <tr>
          <td class="detail-row detail-label">Email</td>
          <td class="detail-row detail-value"><a href="mailto:${email}" style="color: #647167; text-decoration: none;">${email}</a></td>
        </tr>
      </table>

      <div style="margin-top: 16px; padding: 14px; background-color: #ffffff; border-radius: 8px; border: 1px solid #e8dfce;">
        <p style="margin: 0 0 6px 0; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #786249;">Message:</p>
        <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #222e26; white-space: pre-wrap;">${message}</p>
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
      <span class="greeting-pill" style="background-color: #ecfdf5; border-color: #a7f3d0; color: #047857;">🌿 Thank You For Visiting VC Cottages</span>
    </div>
    <h2 class="salutation">Vanakkam ${guestName},</h2>

    <p class="lead-paragraph">
      We want to extend our heartfelt gratitude for choosing <strong>VC Cottages</strong> for your Nilgiris getaway. It was an absolute pleasure hosting you and your group.
    </p>

    <p style="font-size: 14.5px; line-height: 1.65; color: #374151; margin-bottom: 20px;">
      We hope you returned home safely with wonderful memories of the crisp mountain air, rolling evening mist over the tea gardens, hot homemade breakfasts, and peaceful nights by the campfire.
    </p>

    <!-- Stay Summary Mini Card -->
    <div class="card-box" style="padding: 16px 20px; margin: 18px 0; background-color: #fbf9f4; border: 1px solid #ebd9b5;">
      <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.2px; color: #8e651e; font-weight: 700; margin-bottom: 8px;">
        Your Stay Reference
      </div>
      <table width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td style="font-size: 13.5px; color: #647167; padding: 4px 0;">Booking Code</td>
          <td style="font-size: 13.5px; font-weight: 700; color: #142a1d; text-align: right; font-family: monospace;">${confirmationCode}</td>
        </tr>
        <tr>
          <td style="font-size: 13.5px; color: #647167; padding: 4px 0;">Accommodation</td>
          <td style="font-size: 13.5px; font-weight: 600; color: #142a1d; text-align: right;">${stayType}</td>
        </tr>
        <tr>
          <td style="font-size: 13.5px; color: #647167; padding: 4px 0;">Dates</td>
          <td style="font-size: 13.5px; font-weight: 600; color: #142a1d; text-align: right;">${formatDateShort(checkIn)} &rarr; ${formatDateShort(checkOut)}</td>
        </tr>
      </table>
    </div>

    <!-- Review Request Showcase Card -->
    <div style="background: linear-gradient(145deg, #0d2217 0%, #153825 100%); border-radius: 14px; padding: 26px 22px; text-align: center; color: #ffffff; margin: 26px 0; box-shadow: 0 4px 14px rgba(13,34,23,0.18);">
      <div style="font-size: 26px; margin-bottom: 6px;">⭐⭐⭐⭐⭐</div>
      <h3 style="font-family: 'Georgia', serif; font-size: 20px; font-weight: 700; margin: 0 0 8px; color: #ffffff;">
        Could you share a quick review on Google?
      </h3>
      <p style="font-size: 13.5px; line-height: 1.6; color: #d6e2d9; max-width: 440px; margin: 0 auto 20px;">
        As a small family-run homestay in the Nilgiris, your review makes an incredible difference in helping future travelers discover our peaceful cottage. It takes less than 60 seconds!
      </p>

      <a href="${googleReviewLink}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #ffffff !important; font-weight: 700; font-size: 14px; padding: 13px 32px; border-radius: 30px; text-decoration: none; box-shadow: 0 3px 10px rgba(217, 119, 6, 0.4); letter-spacing: 0.3px;">
        ⭐ Write a 5-Star Review on Google
      </a>
    </div>

    <!-- Return Guest Privilege Perk -->
    <div style="background-color: #faf7f2; border: 1px dashed #d4af37; border-radius: 12px; padding: 18px 20px; margin: 24px 0;">
      <p style="margin: 0 0 6px 0; font-size: 13.5px; font-weight: 700; color: #142a1d;">
        🎁 Return Guest Privilege
      </p>
      <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #526056;">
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
