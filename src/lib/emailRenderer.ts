import { COTTAGE, EPASS_INFO, whatsappLink } from "./cottage";
import {
  EmailTemplateData,
  formatBodyHtml,
  interpolateString,
  getSampleTemplateVariables,
} from "./emailTemplates";
import { wrapLuxuryEmailTemplate } from "./email";

export interface RenderedEmail {
  subject: string;
  preheader: string;
  html: string;
}

/**
 * Builds the complete luxury HTML email for a given template and variable mapping.
 */
export function renderEmail(
  template: EmailTemplateData,
  rawVariables: Record<string, string | number | null | undefined>
): RenderedEmail {
  // Merge provided variables with sample fallbacks
  const sampleVars = getSampleTemplateVariables();
  const variables: Record<string, string> = {
    ...sampleVars,
  };

  for (const [k, v] of Object.entries(rawVariables)) {
    if (v !== undefined && v !== null) {
      variables[k] = String(v);
    }
  }

  const subject = interpolateString(template.subject, variables);
  const preheader = interpolateString(template.preheader || "", variables);
  const badgeText = interpolateString(template.badgeText || "", variables);
  const headline = interpolateString(template.headline || "", variables);
  const bodyHtml = formatBodyHtml(interpolateString(template.bodyText, variables));
  const noticeText = interpolateString(template.noticeText || "", variables);
  const footerQuote = interpolateString(template.footerQuote || "", variables);

  const whatsappUrl = whatsappLink(
    `Hi VC Cottages! Regarding booking ${variables.confirmationCode || "reservation"}.`
  );
  const mapsUrl = "https://www.google.com/maps/search/?api=1&query=11.342329,76.761467";

  let innerContentHtml = `
    ${badgeText ? `
    <div style="margin-bottom: 6px;">
      <span class="greeting-pill">${badgeText}</span>
    </div>` : ""}
    
    ${headline ? `<h2 class="salutation">${headline}</h2>` : ""}

    <div class="lead-paragraph">
      ${bodyHtml}
    </div>
  `;

  // Template specific structured blocks
  if (template.key === "booking") {
    innerContentHtml += `
      <div class="card-box">
        <div class="code-banner">
          <p class="code-label">Booking Confirmation Code</p>
          <p class="code-value">${variables.confirmationCode}</p>
        </div>

        <table width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td class="detail-row detail-label">Stay Type</td>
            <td class="detail-row detail-value">${variables.stayType}</td>
          </tr>
          <tr>
            <td class="detail-row detail-label">Check-in</td>
            <td class="detail-row detail-value">${variables.checkIn} <span style="font-size:12px;font-weight:normal;color:#9aa89f;">(from 1:00 PM)</span></td>
          </tr>
          <tr>
            <td class="detail-row detail-label">Check-out</td>
            <td class="detail-row detail-value">${variables.checkOut} <span style="font-size:12px;font-weight:normal;color:#9aa89f;">(by 11:00 AM)</span></td>
          </tr>
          <tr>
            <td class="detail-row detail-label">Duration &amp; Party</td>
            <td class="detail-row detail-value">${variables.nights} Night${Number(variables.nights) > 1 ? "s" : ""} · ${variables.guests} Adult${Number(variables.guests) > 1 ? "s" : ""}</td>
          </tr>
          <tr>
            <td class="detail-row detail-label">Total Amount</td>
            <td class="detail-row detail-value" style="font-size: 15px; color: #fdf6e2;">${variables.totalAmount}</td>
          </tr>
          <tr>
            <td class="detail-row detail-label">Amount Paid (${variables.paymentPlan || "Full"})</td>
            <td class="detail-row detail-value" style="color: #4ade80;">${variables.amountPaid}</td>
          </tr>
          ${variables.amountDue && variables.amountDue !== "₹0" ? `
          <tr>
            <td class="detail-row detail-label">Balance Payable at Check-in</td>
            <td class="detail-row detail-value" style="color: #f87171; font-size: 15px;">${variables.amountDue}</td>
          </tr>` : ""}
        </table>
      </div>

      <div class="perks-grid">
        <p style="margin: 0 0 10px 0; font-weight: 700; color: #d4af37; font-size: 13px; text-transform: uppercase; letter-spacing: 0.8px;">
          Included With Your Stay:
        </p>
        <div class="perk-item">☕ <strong>Hot Nilgiris Breakfast</strong> — Fresh homemade breakfast served every morning.</div>
        <div class="perk-item">🔥 <strong>Campfire &amp; Sunset Deck</strong> — 360° valley viewpoints and evening bonfires.</div>
        <div class="perk-item">📶 <strong>Fast Wi-Fi &amp; Free Parking</strong> — Secure step-free parking inside property gates.</div>
        <div class="perk-item">🚕 <strong>Local Travel Assistance</strong> — Free Coonoor station pickup; cab on request.</div>
      </div>
    `;
  } else if (template.key === "payment") {
    innerContentHtml += `
      <div class="card-box">
        <div class="code-banner" style="border-color: #059669; background-color: #0f241a;">
          <p class="code-label" style="color: #34d399;">Booking Reference</p>
          <p class="code-value" style="color: #6ee7b7;">${variables.confirmationCode}</p>
        </div>

        <table width="100%" cellspacing="0" cellpadding="0">
          <tr><td class="detail-row detail-label">Stay Type</td><td class="detail-row detail-value">${variables.stayType}</td></tr>
          <tr><td class="detail-row detail-label">Dates</td><td class="detail-row detail-value">${variables.checkIn} → ${variables.checkOut}</td></tr>
          <tr><td class="detail-row detail-label">Verified Amount Paid</td><td class="detail-row detail-value" style="color: #4ade80; font-size: 15px;">${variables.amountPaid} (Verified)</td></tr>
          <tr><td class="detail-row detail-label">Balance Due at Check-in</td><td class="detail-row detail-value" style="${variables.amountDue && variables.amountDue !== "₹0" ? "color: #f87171;" : "color: #4ade80;"}">${variables.amountDue || "₹0 (Paid in Full)"}</td></tr>
        </table>
      </div>
    `;
  } else if (template.key === "cancellation") {
    innerContentHtml += `
      <div class="reason-card">
        <div style="font-size: 11px; font-weight: 700; color: #f87171; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 5px;">
          Reason for Cancellation:
        </div>
        <p style="font-size: 14.5px; font-weight: 600; color: #fca5a5; margin: 0; line-height: 1.5;">
          ${variables.cancellationReason || "Cancelled by host"}
        </p>
      </div>

      <div class="card-box">
        <table width="100%" cellspacing="0" cellpadding="0">
          <tr><td class="detail-row detail-label">Confirmation Code</td><td class="detail-row detail-value" style="font-family: monospace;">${variables.confirmationCode}</td></tr>
          <tr><td class="detail-row detail-label">Stay Type</td><td class="detail-row detail-value">${variables.stayType}</td></tr>
          <tr><td class="detail-row detail-label">Original Dates</td><td class="detail-row detail-value">${variables.checkIn} &rarr; ${variables.checkOut}</td></tr>
          <tr><td class="detail-row detail-label">Total Amount</td><td class="detail-row detail-value">${variables.totalAmount}</td></tr>
        </table>
      </div>
    `;
  } else if (template.key === "checkout_review") {
    innerContentHtml += `
      <div class="card-box" style="padding: 16px 20px; margin: 18px 0; background-color: #1a231d; border: 1px solid #3d3118;">
        <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: #d4af37; font-weight: 700; margin-bottom: 8px;">
          Your Stay Reference
        </div>
        <table width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td style="font-size: 13.5px; color: #9aa89f; padding: 4px 0;">Booking Code</td>
            <td style="font-size: 13.5px; font-weight: 700; color: #fdf6e2; text-align: right; font-family: monospace;">${variables.confirmationCode}</td>
          </tr>
          <tr>
            <td style="font-size: 13.5px; color: #9aa89f; padding: 4px 0;">Accommodation</td>
            <td style="font-size: 13.5px; font-weight: 600; color: #fdf6e2; text-align: right;">${variables.stayType}</td>
          </tr>
          <tr>
            <td style="font-size: 13.5px; color: #9aa89f; padding: 4px 0;">Dates</td>
            <td style="font-size: 13.5px; font-weight: 600; color: #fdf6e2; text-align: right;">${variables.checkIn} &rarr; ${variables.checkOut}</td>
          </tr>
        </table>
      </div>

      <div style="background: linear-gradient(145deg, #090e0b 0%, #151e18 55%, #241c0e 100%); border: 1px solid #5e461b; border-radius: 16px; padding: 28px 22px; text-align: center; color: #ffffff; margin: 26px 0; box-shadow: 0 8px 24px rgba(0,0,0,0.5);">
        <div style="font-size: 26px; margin-bottom: 8px;">⭐⭐⭐⭐⭐</div>
        <h3 style="font-family: 'Georgia', serif; font-size: 21px; font-weight: 700; margin: 0 0 10px; color: #ffffff; letter-spacing: 0.5px;">
          Could you share a quick review on Google?
        </h3>
        <p style="font-size: 14px; line-height: 1.65; color: #d6ded8; max-width: 440px; margin: 0 auto 22px;">
          As a family-run homestay in the Nilgiris, your review makes an incredible difference in helping future travelers discover our peaceful cottage. It takes less than 60 seconds!
        </p>

        <a href="${variables.reviewUrl || "https://www.google.com/maps/search/?api=1&query=VC+Cottages+Coonoor"}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: linear-gradient(135deg, #d4af37 0%, #b8860b 50%, #946508 100%); color: #120e06 !important; font-weight: 700; font-size: 14px; padding: 13px 34px; border-radius: 30px; text-decoration: none; box-shadow: 0 4px 16px rgba(212,175,55,0.35); letter-spacing: 0.3px; border: 1px solid #f6d274;">
          ⭐ Write a 5-Star Review on Google
        </a>
      </div>
    `;
  } else if (template.key === "host_alert_booking") {
    innerContentHtml += `
      <div class="card-box">
        <div class="code-banner">
          <p class="code-label">Booking Code</p>
          <p class="code-value">${variables.confirmationCode}</p>
        </div>

        <table width="100%" cellspacing="0" cellpadding="0">
          <tr><td class="detail-row detail-label">Guest Name</td><td class="detail-row detail-value">${variables.guestName}</td></tr>
          <tr><td class="detail-row detail-label">Phone</td><td class="detail-row detail-value"><a href="tel:${variables.guestPhone}" style="color: #f3cf7a; text-decoration: none; font-weight: bold;">${variables.guestPhone}</a></td></tr>
          <tr><td class="detail-row detail-label">Email</td><td class="detail-row detail-value"><a href="mailto:${variables.guestEmail}" style="color: #ced7d0; text-decoration: none;">${variables.guestEmail}</a></td></tr>
          <tr><td class="detail-row detail-label">Stay Type</td><td class="detail-row detail-value">${variables.stayType}</td></tr>
          <tr><td class="detail-row detail-label">Dates</td><td class="detail-row detail-value">${variables.checkIn} &rarr; ${variables.checkOut} (${variables.nights}N)</td></tr>
          <tr><td class="detail-row detail-label">Total Amount</td><td class="detail-row detail-value" style="font-size: 15px; color: #fdf6e2;">${variables.totalAmount}</td></tr>
          <tr><td class="detail-row detail-label">Paid Online</td><td class="detail-row detail-value" style="color: #4ade80;">${variables.amountPaid}</td></tr>
          ${variables.amountDue && variables.amountDue !== "₹0" ? `<tr><td class="detail-row detail-label">Due at Check-in</td><td class="detail-row detail-value" style="color: #f87171;">${variables.amountDue}</td></tr>` : ""}
          ${variables.upiRef ? `<tr><td class="detail-row detail-label">UPI Reference (UTR)</td><td class="detail-row detail-value" style="font-family: monospace; font-weight: bold; color: #f3cf7a;">${variables.upiRef}</td></tr>` : ""}
        </table>
      </div>
    `;
  } else if (template.key === "host_alert_inquiry") {
    innerContentHtml += `
      <div class="card-box">
        <table width="100%" cellspacing="0" cellpadding="0">
          <tr><td class="detail-row detail-label">Sender Name</td><td class="detail-row detail-value">${variables.guestName}</td></tr>
          <tr><td class="detail-row detail-label">Phone</td><td class="detail-row detail-value"><a href="tel:${variables.guestPhone}" style="color: #f3cf7a; text-decoration: none; font-weight: bold;">${variables.guestPhone}</a></td></tr>
          <tr><td class="detail-row detail-label">Email</td><td class="detail-row detail-value"><a href="mailto:${variables.guestEmail}" style="color: #ced7d0; text-decoration: none;">${variables.guestEmail}</a></td></tr>
        </table>

        <div style="margin-top: 16px; padding: 14px; background-color: #121814; border-radius: 8px; border: 1px solid #3d3118;">
          <p style="margin: 0 0 6px 0; font-size: 11px; font-weight: 700; text-transform: uppercase; color: #caa23c; letter-spacing: 1px;">Message:</p>
          <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #ede5d8; white-space: pre-wrap;">${variables.message}</p>
        </div>
      </div>
    `;
  }

  // Notice box if present
  if (noticeText) {
    innerContentHtml += `
      <div style="background-color: #261c0c; border: 1px solid #694a15; border-radius: 10px; padding: 14px 16px; margin: 20px 0; font-size: 13px; color: #fcd34d; line-height: 1.5;">
        ${noticeText}
      </div>
    `;
  }

  // Nilgiris E-Pass reminder for guest booking & payment emails
  if (EPASS_INFO.enabled && (template.key === "booking" || template.key === "payment")) {
    innerContentHtml += `
      <div style="background-color: #16221b; border: 1px solid #3f624c; border-radius: 10px; padding: 14px 16px; margin: 20px 0; font-size: 13px; color: #e2ede6; line-height: 1.55;">
        <p style="margin: 0 0 6px 0; font-weight: 700; color: #f3cf7a; font-size: 13px;">
          🚗 ${EPASS_INFO.headline}
        </p>
        <p style="margin: 0 0 8px 0; color: #d6ded8;">
          ${EPASS_INFO.shortNote} Save a screenshot of your QR code offline before climbing the ghat road (mobile signal can be weak).
        </p>
        <a href="${EPASS_INFO.officialUrl}" target="_blank" rel="noopener noreferrer" style="color: #6ee7b7; font-weight: 700; text-decoration: underline;">
          Apply free at ${EPASS_INFO.officialDomain} &rarr;
        </a>
      </div>
    `;
  }

  // Action Buttons
  innerContentHtml += `
    <div style="text-align: center; margin: 28px 0 10px;">
      <a href="${whatsappUrl}" class="btn-primary">
        💬 Connect on WhatsApp
      </a>
      <a href="${mapsUrl}" class="btn-secondary">
        📍 Get Directions
      </a>
    </div>
  `;

  // Custom signoff quote
  const finalContentHtml = `
    ${innerContentHtml}
    ${footerQuote ? `
    <div class="signoff-box">
      <p class="quote-text">&ldquo;${footerQuote.replace(/^["“]|["”]$/g, "")}&rdquo;</p>
      <p class="signoff-author">Warm regards,</p>
      <p class="signoff-role">The VC Cottages Family &amp; Caretaking Team</p>
    </div>` : ""}
  `;

  const html = wrapLuxuryEmailTemplate({
    title: subject,
    preheader,
    contentHtml: finalContentHtml,
  });

  return {
    subject,
    preheader,
    html,
  };
}

