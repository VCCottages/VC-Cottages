import nodemailer from "nodemailer";
import { COTTAGE, formatINR, formatDateShort, whatsappLink } from "@/lib/cottage";

// ─── SMTP Transporter Setup ───
// Supports standard SMTP (Gmail App Password, Zoho, SES, Brevo, custom SMTP)
// If not configured, gracefully logs to console without throwing errors.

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

// ─── Base HTML Email Layout ───
function wrapEmailTemplate({
  headline,
  preheader,
  contentHtml,
}: {
  headline: string;
  preheader: string;
  contentHtml: string;
}): string {
  const whatsappUrl = whatsappLink("Hello VC Cottages! I have an inquiry regarding my booking.");

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${headline}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f7f4ed; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1c2b20; }
    .wrapper { width: 100%; max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e7decb; }
    .header { background: linear-gradient(135deg, #142a1d 0%, #1e3b2b 100%); padding: 32px 24px; text-align: center; }
    .brand-title { color: #fbf7ef; font-size: 22px; font-weight: 700; letter-spacing: 0.5px; margin: 0; }
    .brand-subtitle { color: #d4af37; font-size: 11px; text-transform: uppercase; letter-spacing: 2px; margin-top: 4px; font-weight: 600; }
    .body { padding: 32px 28px; }
    .headline { font-size: 20px; font-weight: 700; color: #142a1d; margin-top: 0; margin-bottom: 12px; }
    .card { background-color: #f7f4ed; border: 1px solid #e8dfce; border-radius: 12px; padding: 20px; margin: 20px 0; }
    .row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px; border-bottom: 1px solid #e8dfce; }
    .row:last-child { border-bottom: none; }
    .label { color: #5a665b; }
    .val { font-weight: 600; color: #142a1d; text-align: right; }
    .badge-cancelled { display: inline-block; background-color: #fee2e2; color: #991b1b; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 700; }
    .badge-confirmed { display: inline-block; background-color: #dcfce7; color: #166534; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 700; }
    .reason-box { background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; padding: 16px; margin: 20px 0; }
    .reason-title { color: #991b1b; font-size: 13px; font-weight: 700; margin: 0 0 6px 0; text-transform: uppercase; letter-spacing: 0.5px; }
    .reason-text { color: #450a0a; font-size: 14px; line-height: 1.5; margin: 0; }
    .btn { display: inline-block; background-color: #b54728; color: #ffffff !important; padding: 12px 28px; border-radius: 9999px; text-decoration: none; font-size: 14px; font-weight: 600; margin-top: 20px; }
    .footer { background-color: #142a1d; padding: 24px; text-align: center; color: #a4b3a8; font-size: 12px; line-height: 1.6; }
    .footer a { color: #d4af37; text-decoration: none; }
  </style>
</head>
<body>
  <div style="display:none;font-size:1px;color:#333;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">
    ${preheader}
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding: 24px 12px;">
    <tr>
      <td align="center">
        <div class="wrapper">
          <div class="header">
            <h1 class="brand-title">VC COTTAGES</h1>
            <div class="brand-subtitle">Coonoor · The Nilgiris</div>
          </div>
          <div class="body">
            ${contentHtml}
          </div>
          <div class="footer">
            <p style="margin: 0 0 8px 0;"><strong>VC Cottages</strong> · ${COTTAGE.address}</p>
            <p style="margin: 0 0 8px 0;">Phone: <a href="tel:+919489392414">+91 94893 92414</a> · Email: <a href="mailto:${COTTAGE.email}">${COTTAGE.email}</a></p>
            <p style="margin: 0;"><a href="${whatsappUrl}">Message Host on WhatsApp</a></p>
          </div>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

// ─── 1. Send Cancellation Email ───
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

  const contentHtml = `
    <div style="margin-bottom: 20px;">
      <span class="badge-cancelled">Reservation Cancelled</span>
    </div>
    <h2 class="headline">Booking Cancellation Notice</h2>
    <p style="font-size: 15px; line-height: 1.6; color: #374151; margin-top: 0;">
      Dear <strong>${guestName}</strong>,
    </p>
    <p style="font-size: 14px; line-height: 1.6; color: #4b5563;">
      We are writing to inform you that your reservation with reference <strong>${confirmationCode}</strong> at VC Cottages has been cancelled.
    </p>

    <div class="reason-box">
      <div class="reason-title">Reason for Cancellation</div>
      <p class="reason-text">${reasonText}</p>
    </div>

    <div class="card">
      <table width="100%" cellspacing="0" cellpadding="0">
        <tr class="row"><td class="label">Confirmation Code</td><td class="val" style="font-family: monospace;">${confirmationCode}</td></tr>
        <tr class="row"><td class="label">Stay Type</td><td class="val">${stayType}</td></tr>
        <tr class="row"><td class="label">Check-in</td><td class="val">${formatDateShort(checkIn)}</td></tr>
        <tr class="row"><td class="label">Check-out</td><td class="val">${formatDateShort(checkOut)}</td></tr>
        <tr class="row"><td class="label">Total Amount</td><td class="val">${formatINR(totalAmount)}</td></tr>
        ${amountPaid > 0 ? `<tr class="row"><td class="label">Amount Paid Online</td><td class="val" style="color: #b54728;">${formatINR(amountPaid)}</td></tr>` : ""}
      </table>
    </div>

    ${amountPaid > 0 ? `
    <p style="font-size: 13px; line-height: 1.5; color: #b45309; background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 12px;">
      <strong>Advance Payment Notice:</strong> If you made an online advance payment of <strong>${formatINR(amountPaid)}</strong>, our reception team is already processing your refund as per our cancellation policy. Please contact us on WhatsApp with your UPI transfer details.
    </p>
    ` : ""}

    <p style="font-size: 14px; line-height: 1.6; color: #4b5563;">
      If you did not request this cancellation or have any questions, please reach out to us directly on WhatsApp or call us immediately.
    </p>

    <div style="text-align: center; margin-top: 24px;">
      <a href="${whatsappLink(`Hello VC Cottages, inquiry regarding cancelled booking ${confirmationCode}`)}" class="btn">
        Chat with Host on WhatsApp
      </a>
    </div>
  `;

  const html = wrapEmailTemplate({
    headline: `Booking Cancellation — VC Cottages (${confirmationCode})`,
    preheader: `Your reservation ${confirmationCode} at VC Cottages has been cancelled. Reason: ${reasonText}`,
    contentHtml,
  });

  return dispatchEmail({
    to: guestEmail,
    subject: `Booking Cancellation — VC Cottages (${confirmationCode})`,
    html,
  });
}

// ─── 2. Send Payment Verified Email ───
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

  const contentHtml = `
    <div style="margin-bottom: 20px;">
      <span class="badge-confirmed">Payment Verified & Confirmed</span>
    </div>
    <h2 class="headline">Payment Received!</h2>
    <p style="font-size: 15px; line-height: 1.6; color: #374151; margin-top: 0;">
      Dear <strong>${guestName}</strong>,
    </p>
    <p style="font-size: 14px; line-height: 1.6; color: #4b5563;">
      Great news! We have verified your UPI payment of <strong>${formatINR(amountPaid)}</strong> for your stay at VC Cottages. Your reservation is officially secured.
    </p>

    <div class="card">
      <table width="100%" cellspacing="0" cellpadding="0">
        <tr class="row"><td class="label">Confirmation Code</td><td class="val" style="font-family: monospace;">${confirmationCode}</td></tr>
        <tr class="row"><td class="label">Stay Type</td><td class="val">${stayType}</td></tr>
        <tr class="row"><td class="label">Check-in</td><td class="val">${formatDateShort(checkIn)} (from 1:00 PM)</td></tr>
        <tr class="row"><td class="label">Check-out</td><td class="val">${formatDateShort(checkOut)} (by 11:00 AM)</td></tr>
        <tr class="row"><td class="label">Amount Paid</td><td class="val" style="color: #166534;">${formatINR(amountPaid)}</td></tr>
        ${amountDue > 0 ? `<tr class="row"><td class="label">Balance Due at Check-in</td><td class="val" style="color: #b54728;">${formatINR(amountDue)}</td></tr>` : `<tr class="row"><td class="label">Balance Due</td><td class="val" style="color: #166534;">₹0 (Paid in Full)</td></tr>`}
      </table>
    </div>

    <p style="font-size: 14px; line-height: 1.6; color: #4b5563;">
      We look forward to welcoming you to the mist and tranquility of Coonoor. Need directions, transport assistance or early check-in? Message us anytime.
    </p>

    <div style="text-align: center; margin-top: 24px;">
      <a href="${whatsappLink(`Hello VC Cottages! Checking in on booking ${confirmationCode}`)}" class="btn">
        Chat with Host on WhatsApp
      </a>
    </div>
  `;

  const html = wrapEmailTemplate({
    headline: `Payment Verified — VC Cottages (${confirmationCode})`,
    preheader: `Your payment of ${formatINR(amountPaid)} for booking ${confirmationCode} is confirmed.`,
    contentHtml,
  });

  return dispatchEmail({
    to: guestEmail,
    subject: `Payment Verified — VC Cottages (${confirmationCode})`,
    html,
  });
}

// ─── 3. Send Booking Confirmation (On Creation) ───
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
  const stayType = mode.toUpperCase() === "ROOM" ? (roomType || "Private Bedroom") : "The Entire Villa";
  const isPending = paymentStatus === "PENDING";

  const contentHtml = `
    <div style="margin-bottom: 20px;">
      <span class="${isPending ? "badge-cancelled" : "badge-confirmed"}" style="${isPending ? "background-color: #fef3c7; color: #92400e;" : ""}">
        ${isPending ? "Payment Verification Pending" : "Reservation Confirmed"}
      </span>
    </div>
    <h2 class="headline">Thank you for booking VC Cottages!</h2>
    <p style="font-size: 15px; line-height: 1.6; color: #374151; margin-top: 0;">
      Dear <strong>${guestName}</strong>,
    </p>
    <p style="font-size: 14px; line-height: 1.6; color: #4b5563;">
      We have received your reservation for <strong>${stayType}</strong> in Coonoor. Here is your summary:
    </p>

    <div class="card">
      <table width="100%" cellspacing="0" cellpadding="0">
        <tr class="row"><td class="label">Confirmation Code</td><td class="val" style="font-family: monospace;">${confirmationCode}</td></tr>
        <tr class="row"><td class="label">Stay Type</td><td class="val">${stayType}</td></tr>
        <tr class="row"><td class="label">Dates</td><td class="val">${formatDateShort(checkIn)} → ${formatDateShort(checkOut)} (${nights} night${nights > 1 ? "s" : ""})</td></tr>
        <tr class="row"><td class="label">Guests</td><td class="val">${guests} guest${guests > 1 ? "s" : ""}</td></tr>
        <tr class="row"><td class="label">Total Amount</td><td class="val">${formatINR(totalAmount)}</td></tr>
        <tr class="row"><td class="label">Amount Paid (${paymentPlan === "ADVANCE" ? "25% Advance" : "Full"})</td><td class="val" style="color: #166534;">${formatINR(amountPaid)}</td></tr>
        ${amountDue > 0 ? `<tr class="row"><td class="label">Due at Check-in</td><td class="val" style="color: #b54728;">${formatINR(amountDue)}</td></tr>` : ""}
      </table>
    </div>

    ${isPending ? `
    <p style="font-size: 13px; line-height: 1.5; color: #78350f; background-color: #fefce8; border: 1px solid #fef08a; border-radius: 8px; padding: 12px;">
      <strong>Note on UPI payments:</strong> Our reception verifies UPI transfers manually. As soon as your transfer is verified, you will receive an updated email confirmation.
    </p>
    ` : ""}

    <div style="text-align: center; margin-top: 24px;">
      <a href="${whatsappLink(`Hello VC Cottages! I booked ${confirmationCode} (${formatDateShort(checkIn)} → ${formatDateShort(checkOut)}).`)}" class="btn">
        Connect on WhatsApp
      </a>
    </div>
  `;

  const html = wrapEmailTemplate({
    headline: `Booking Received — VC Cottages (${confirmationCode})`,
    preheader: `Thank you ${guestName}! Your booking ${confirmationCode} for ${stayType} has been received.`,
    contentHtml,
  });

  return dispatchEmail({
    to: guestEmail,
    subject: `Booking Received — VC Cottages (${confirmationCode})`,
    html,
  });
}

// ─── Dispatch Engine (Transport or Console Fallback) ───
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
    console.log(`Configure SMTP_HOST, SMTP_USER, SMTP_PASS in .env to send real emails.`);
    console.log(`======================================================\n`);
    return true; // Return true so booking/cancellation flow continues seamlessly
  }

  try {
    const info = await transporter.sendMail({
      from: SMTP_FROM,
      to,
      subject,
      html,
    });
    console.log(`[AUTO-MAIL SENT] MessageId: ${info.messageId} to: ${to}`);
    return true;
  } catch (err) {
    console.error(`[AUTO-MAIL ERROR] Failed sending to ${to}:`, err);
    return false;
  }
}

