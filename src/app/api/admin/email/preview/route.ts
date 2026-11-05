import { NextRequest, NextResponse } from "next/server";
import {
  wrapLuxuryEmailTemplate,
  sendBookingConfirmationEmail,
  sendPaymentVerifiedEmail,
  sendCancellationEmail,
} from "@/lib/email";

export const dynamic = "force-dynamic";

// GET /api/admin/email/preview?type=booking|payment|cancellation
// Renders the exact luxury HTML email template directly in the browser for instant preview
export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const type = searchParams.get("type") || "booking";

  let title = "Reservation Confirmed — VC Cottages (VC-SAMPLE)";
  let preheader = "Vanakkam Rasa! Your booking for Deluxe Double Room at VC Cottages has been confirmed.";
  let contentHtml = "";

  if (type === "cancellation") {
    title = "Booking Cancellation — VC Cottages (VC-SAMPLE)";
    preheader = "Your booking VC-SAMPLE at VC Cottages has been cancelled.";
    contentHtml = `
      <div style="margin-bottom: 6px;">
        <span class="greeting-pill" style="background-color: #fee2e2; border-color: #fca5a5; color: #991b1b;">Reservation Cancelled</span>
      </div>
      <h2 class="salutation">Dear Rasa,</h2>

      <p class="lead-paragraph">
        We are writing to notify you that your reservation with reference <strong>VC-SAMPLE</strong> at VC Cottages has been cancelled.
      </p>

      <div class="reason-card">
        <div style="font-size: 11px; font-weight: 700; color: #991b1b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">
          Reason for Cancellation:
        </div>
        <p style="font-size: 14px; font-weight: 600; color: #7f1d1d; margin: 0; line-height: 1.5;">
          Scheduled annual cottage maintenance on the ground floor.
        </p>
      </div>

      <div class="card-box">
        <table width="100%" cellspacing="0" cellpadding="0">
          <tr><td class="detail-row detail-label">Confirmation Code</td><td class="detail-row detail-value" style="font-family: monospace;">VC-SAMPLE</td></tr>
          <tr><td class="detail-row detail-label">Stay Type</td><td class="detail-row detail-value">Deluxe Double Room</td></tr>
          <tr><td class="detail-row detail-label">Original Dates</td><td class="detail-row detail-value">20 Dec &rarr; 22 Dec 2026</td></tr>
          <tr><td class="detail-row detail-label">Total Amount</td><td class="detail-row detail-value">₹6,000</td></tr>
          <tr><td class="detail-row detail-label">Amount Paid Online</td><td class="detail-row detail-value" style="color: #b54728; font-weight: 700;">₹1,500</td></tr>
        </table>
      </div>

      <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 14px 16px; margin: 18px 0; font-size: 13px; color: #854d0e; line-height: 1.5;">
        <strong>Advance Payment Refund:</strong> If you made an online advance payment of <strong>₹1,500</strong>, our reception is processing your refund as per policy.
      </div>

      <div style="text-align: center; margin: 28px 0 10px;">
        <a href="https://wa.me/919489392414" class="btn-primary">
          💬 Chat with Host on WhatsApp
        </a>
      </div>
    `;
  } else if (type === "payment") {
    title = "Payment Verified — VC Cottages (VC-SAMPLE)";
    preheader = "Your payment of ₹1,500 for booking VC-SAMPLE is verified and confirmed.";
    contentHtml = `
      <div style="margin-bottom: 6px;">
        <span class="greeting-pill" style="background-color: #d1fae5; border-color: #a7f3d0; color: #065f46;">Payment Verified &amp; Confirmed</span>
      </div>
      <h2 class="salutation">Dear Rasa,</h2>

      <p class="lead-paragraph">
        Wonderful news! We have verified your payment of <strong>₹1,500</strong> for reservation <strong>VC-SAMPLE</strong>. Your stay at VC Cottages is officially secured.
      </p>

      <div class="card-box">
        <div class="code-banner" style="border-color: #10b981; background-color: #f0fdf4;">
          <p class="code-label" style="color: #065f46;">Booking Reference</p>
          <p class="code-value" style="color: #047857;">VC-SAMPLE</p>
        </div>

        <table width="100%" cellspacing="0" cellpadding="0">
          <tr><td class="detail-row detail-label">Stay Type</td><td class="detail-row detail-value">Super Deluxe Balcony Room</td></tr>
          <tr><td class="detail-row detail-label">Check-in</td><td class="detail-row detail-value">20 Dec 2026 (1:00 PM)</td></tr>
          <tr><td class="detail-row detail-label">Check-out</td><td class="detail-row detail-value">22 Dec 2026 (11:00 AM)</td></tr>
          <tr><td class="detail-row detail-label">Amount Paid</td><td class="detail-row detail-value" style="color: #065f46;">₹1,500 (Verified)</td></tr>
          <tr><td class="detail-row detail-label">Balance Due at Check-in</td><td class="detail-row detail-value" style="color: #b54728;">₹4,500</td></tr>
        </table>
      </div>

      <div style="text-align: center; margin: 28px 0 10px;">
        <a href="https://wa.me/919489392414" class="btn-primary">
          💬 Connect on WhatsApp
        </a>
      </div>
    `;
  } else {
    // Default: booking confirmation
    contentHtml = `
      <div style="margin-bottom: 6px;">
        <span class="greeting-pill">Vanakkam &amp; Greetings from Coonoor</span>
      </div>
      <h2 class="salutation">Dear Rasa,</h2>

      <p class="lead-paragraph">
        We are delighted to receive your booking for <strong>The Entire Villa (5 Bedrooms)</strong>. Your mountain escape is in good hands — our team at Bengal 7 Acre is already preparing for your stay.
      </p>

      <div class="card-box">
        <div class="code-banner">
          <p class="code-label">Booking Confirmation Code</p>
          <p class="code-value">VC-SAMPLE</p>
        </div>

        <table width="100%" cellspacing="0" cellpadding="0">
          <tr><td class="detail-row detail-label">Stay Type</td><td class="detail-row detail-value">The Entire Villa (5 Bedrooms)</td></tr>
          <tr><td class="detail-row detail-label">Check-in</td><td class="detail-row detail-value">20 Dec 2026 <span style="font-size:12px;font-weight:normal;color:#647167;">(from 1:00 PM)</span></td></tr>
          <tr><td class="detail-row detail-label">Check-out</td><td class="detail-row detail-value">22 Dec 2026 <span style="font-size:12px;font-weight:normal;color:#647167;">(by 11:00 AM)</span></td></tr>
          <tr><td class="detail-row detail-label">Duration &amp; Party</td><td class="detail-row detail-value">2 Nights &nbsp;·&nbsp; 10 Guests</td></tr>
          <tr><td class="detail-row detail-label">Total Amount</td><td class="detail-row detail-value" style="font-size: 15px;">₹50,000</td></tr>
          <tr><td class="detail-row detail-label">Amount Paid (Full)</td><td class="detail-row detail-value" style="color: #065f46;">₹50,000</td></tr>
          <tr><td class="detail-row detail-label">Balance Payable</td><td class="detail-row detail-value" style="color: #065f46;">₹0 (Paid in Full)</td></tr>
          <tr>
            <td class="detail-row detail-label">Status</td>
            <td class="detail-row detail-value">
              <span class="badge-status badge-confirmed">Confirmed</span>
            </td>
          </tr>
        </table>
      </div>

      <div class="perks-grid">
        <p style="margin: 0 0 10px 0; font-weight: 700; color: #142a1d; font-size: 13px; text-transform: uppercase; letter-spacing: 0.8px;">
          Included With Your Stay:
        </p>
        <div class="perk-item">☕ <strong>Hot Nilgiris Breakfast</strong> — Fresh homemade breakfast served every morning.</div>
        <div class="perk-item">🔥 <strong>Campfire &amp; Sunset Deck</strong> — 360° valley viewpoints and evening bonfires.</div>
        <div class="perk-item">📶 <strong>Fast Wi-Fi &amp; Free Parking</strong> — Secure step-free parking inside property gates.</div>
        <div class="perk-item">🚕 <strong>Local Travel Assistance</strong> — Free Coonoor station pickup; Coimbatore cab on request.</div>
      </div>

      <div style="text-align: center; margin: 28px 0 10px;">
        <a href="https://wa.me/919489392414" class="btn-primary">
          💬 Message Host on WhatsApp
        </a>
        <a href="https://www.google.com/maps/search/?api=1&query=11.342329,76.761467" class="btn-secondary">
          📍 Get Directions
        </a>
      </div>
    `;
  }

  // Replace cid:vclogo with the actual web image url for browser preview
  const previewHtml = wrapLuxuryEmailTemplate({
    title,
    preheader,
    contentHtml,
  }).replace('src="cid:vclogo"', 'src="/images/vc-logo.png"');

  return new NextResponse(previewHtml, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}

