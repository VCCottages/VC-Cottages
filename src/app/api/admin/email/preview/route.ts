import { NextRequest, NextResponse } from "next/server";
import {
  wrapLuxuryEmailTemplate,
} from "@/lib/email";

export const dynamic = "force-dynamic";

// GET /api/admin/email/preview?type=booking|payment|cancellation|review
// Renders the exact luxury Dark + Royal Gold HTML email template directly in the browser for instant preview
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
        <span class="greeting-pill" style="background-color: #2e0f0f; border-color: #6b1e1e; color: #fca5a5;">Reservation Cancelled</span>
      </div>
      <h2 class="salutation">Dear Rasa,</h2>

      <p class="lead-paragraph">
        We are writing to notify you that your reservation with reference <strong>VC-SAMPLE</strong> at VC Cottages has been cancelled.
      </p>

      <div class="reason-card">
        <div style="font-size: 11px; font-weight: 700; color: #f87171; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 5px;">
          Reason for Cancellation:
        </div>
        <p style="font-size: 14.5px; font-weight: 600; color: #fca5a5; margin: 0; line-height: 1.5;">
          Scheduled annual cottage maintenance on the ground floor.
        </p>
      </div>

      <div class="card-box">
        <table width="100%" cellspacing="0" cellpadding="0">
          <tr><td class="detail-row detail-label">Confirmation Code</td><td class="detail-row detail-value" style="font-family: monospace;">VC-SAMPLE</td></tr>
          <tr><td class="detail-row detail-label">Stay Type</td><td class="detail-row detail-value">Deluxe Double Room</td></tr>
          <tr><td class="detail-row detail-label">Original Dates</td><td class="detail-row detail-value">20 Dec &rarr; 22 Dec 2026</td></tr>
          <tr><td class="detail-row detail-label">Total Amount</td><td class="detail-row detail-value">₹6,000</td></tr>
          <tr><td class="detail-row detail-label">Amount Paid Online</td><td class="detail-row detail-value" style="color: #f87171; font-weight: 700;">₹1,500</td></tr>
        </table>
      </div>

      <div style="background-color: #261c0c; border: 1px solid #694a15; border-radius: 10px; padding: 14px 16px; margin: 18px 0; font-size: 13px; color: #fcd34d; line-height: 1.5;">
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
        <span class="greeting-pill" style="background-color: #0f2b1d; border-color: #165b38; color: #6ee7b7;">Payment Verified &amp; Confirmed</span>
      </div>
      <h2 class="salutation">Dear Rasa,</h2>

      <p class="lead-paragraph">
        Wonderful news! We have verified your payment of <strong>₹1,500</strong> for reservation <strong>VC-SAMPLE</strong>. Your stay at VC Cottages is officially secured.
      </p>

      <div class="card-box">
        <div class="code-banner" style="border-color: #059669; background-color: #0f241a;">
          <p class="code-label" style="color: #34d399;">Booking Reference</p>
          <p class="code-value" style="color: #6ee7b7;">VC-SAMPLE</p>
        </div>

        <table width="100%" cellspacing="0" cellpadding="0">
          <tr><td class="detail-row detail-label">Stay Type</td><td class="detail-row detail-value">Super Deluxe Balcony Room</td></tr>
          <tr><td class="detail-row detail-label">Check-in</td><td class="detail-row detail-value">20 Dec 2026 (1:00 PM)</td></tr>
          <tr><td class="detail-row detail-label">Check-out</td><td class="detail-row detail-value">22 Dec 2026 (11:00 AM)</td></tr>
          <tr><td class="detail-row detail-label">Amount Paid</td><td class="detail-row detail-value" style="color: #4ade80;">₹1,500 (Verified)</td></tr>
          <tr><td class="detail-row detail-label">Balance Due at Check-in</td><td class="detail-row detail-value" style="color: #f87171;">₹4,500</td></tr>
        </table>
      </div>

      <div style="text-align: center; margin: 28px 0 10px;">
        <a href="https://wa.me/919489392414" class="btn-primary">
          💬 Connect on WhatsApp
        </a>
      </div>
    `;
  } else if (type === "review" || type === "checkout") {
    title = "Thank You For Visiting VC Cottages (VC-SAMPLE)";
    preheader = "Vanakkam Rasa! Thank you for staying at VC Cottages on Bengal 7 Acre, Coonoor. We would love your review!";
    contentHtml = `
      <div style="margin-bottom: 6px;">
        <span class="greeting-pill" style="background-color: #211c11; border-color: #6e501b; color: #f5c862;">🌿 Thank You For Visiting VC Cottages</span>
      </div>
      <h2 class="salutation">Vanakkam Rasa,</h2>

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
            <td style="font-size: 13.5px; font-weight: 700; color: #fdf6e2; text-align: right; font-family: monospace;">VC-SAMPLE</td>
          </tr>
          <tr>
            <td style="font-size: 13.5px; color: #9aa89f; padding: 4px 0;">Accommodation</td>
            <td style="font-size: 13.5px; font-weight: 600; color: #fdf6e2; text-align: right;">The Entire Villa (5 Bedrooms)</td>
          </tr>
          <tr>
            <td style="font-size: 13.5px; color: #9aa89f; padding: 4px 0;">Dates</td>
            <td style="font-size: 13.5px; font-weight: 600; color: #fdf6e2; text-align: right;">20 Dec &rarr; 22 Dec 2026</td>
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

        <a href="https://www.google.com/maps/search/?api=1&query=VC+Cottages+Bengal+7+Acre+Coonoor" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: linear-gradient(135deg, #d4af37 0%, #b8860b 50%, #946508 100%); color: #120e06 !important; font-weight: 700; font-size: 14px; padding: 13px 34px; border-radius: 30px; text-decoration: none; box-shadow: 0 4px 16px rgba(212,175,55,0.35); letter-spacing: 0.3px; border: 1px solid #f6d274;">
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
        <a href="https://wa.me/919489392414" class="btn-secondary" style="margin-left: 0;">
          💬 Have Suggestions? Message Host on WhatsApp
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
          <tr><td class="detail-row detail-label">Check-in</td><td class="detail-row detail-value">20 Dec 2026 <span style="font-size:12px;font-weight:normal;color:#9aa89f;">(from 1:00 PM)</span></td></tr>
          <tr><td class="detail-row detail-label">Check-out</td><td class="detail-row detail-value">22 Dec 2026 <span style="font-size:12px;font-weight:normal;color:#9aa89f;">(by 11:00 AM)</span></td></tr>
          <tr><td class="detail-row detail-label">Duration &amp; Party</td><td class="detail-row detail-value">2 Nights &nbsp;·&nbsp; 10 Guests</td></tr>
          <tr><td class="detail-row detail-label">Total Amount</td><td class="detail-row detail-value" style="font-size: 15px; color: #fdf6e2;">₹50,000</td></tr>
          <tr><td class="detail-row detail-label">Amount Paid (Full)</td><td class="detail-row detail-value" style="color: #4ade80;">₹50,000</td></tr>
          <tr><td class="detail-row detail-label">Balance Payable</td><td class="detail-row detail-value" style="color: #4ade80;">₹0 (Paid in Full)</td></tr>
          <tr>
            <td class="detail-row detail-label">Status</td>
            <td class="detail-row detail-value">
              <span class="badge-status badge-confirmed">Confirmed</span>
            </td>
          </tr>
        </table>
      </div>

      <div class="perks-grid">
        <p style="margin: 0 0 10px 0; font-weight: 700; color: #d4af37; font-size: 13px; text-transform: uppercase; letter-spacing: 0.8px;">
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
