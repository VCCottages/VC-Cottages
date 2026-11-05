import { db } from "./db";
import { COTTAGE, formatINR, formatDateShort, whatsappLink } from "./cottage";

export interface EmailTemplateData {
  key: string;
  name: string;
  description: string;
  subject: string;
  preheader: string;
  badgeText: string;
  headline: string;
  bodyText: string;
  noticeText: string;
  footerQuote: string;
  isActive: boolean;
}

export const DEFAULT_EMAIL_TEMPLATES: Record<string, Omit<EmailTemplateData, "key">> = {
  booking: {
    name: "Reservation Confirmed / Placed",
    description: "Sent to the guest as soon as they complete their booking on the website.",
    subject: "Booking Confirmation — VC Cottages ({{confirmationCode}})",
    preheader: "Vanakkam {{guestName}}! Your booking {{confirmationCode}} for {{stayType}} has been received.",
    badgeText: "Vanakkam & Greetings from Coonoor",
    headline: "Dear {{guestName}},",
    bodyText:
      "We are delighted to receive your booking for **{{stayType}}**. Your mountain escape is in good hands — our caretaking team at Bengal 7 Acre is already preparing for your arrival.\n\nWe look forward to welcoming you to the cool breezes, rolling tea garden mist, and warm hospitality of the Nilgiris.",
    noticeText:
      "UPI Payment Verification: Our reception team verifies UPI transfers manually. Once confirmed, you will receive an updated official payment receipt with zero balance.",
    footerQuote: "“A homely stay, peaceful vibes, relaxed moments amidst tea gardens & mist.”",
    isActive: true,
  },
  payment: {
    name: "Official Payment Verified Receipt",
    description: "Sent to the guest once Reception marks their UPI advance or full payment as verified.",
    subject: "Payment Verified — VC Cottages ({{confirmationCode}})",
    preheader: "Thank you {{guestName}}! Your payment of {{amountPaid}} for booking {{confirmationCode}} has been verified.",
    badgeText: "Payment Verified & Confirmed",
    headline: "Dear {{guestName}},",
    bodyText:
      "Wonderful news! We have verified your payment of **{{amountPaid}}** for reservation **{{confirmationCode}}**. Your stay at VC Cottages is officially secured.\n\nThe kettle will be on and the fireplace ready when you arrive in the hills. If you need assistance with local cabs, sightseeing advice, or special meal preferences, message our team anytime.",
    noticeText:
      "Check-in Instructions: Gate open from 1:00 PM. Free parking available inside property gates. Show your confirmation code at Reception upon arrival.",
    footerQuote: "“A homely stay, peaceful vibes, relaxed moments amidst tea gardens & mist.”",
    isActive: true,
  },
  cancellation: {
    name: "Booking Cancellation Notice",
    description: "Sent to the guest when a reservation is cancelled by the host or guest request.",
    subject: "Booking Cancellation — VC Cottages ({{confirmationCode}})",
    preheader: "Booking {{confirmationCode}} at VC Cottages has been cancelled. Reason: {{cancellationReason}}",
    badgeText: "Reservation Cancelled",
    headline: "Dear {{guestName}},",
    bodyText:
      "We are writing to notify you that your reservation with reference **{{confirmationCode}}** at VC Cottages has been cancelled.\n\nIf you did not request this cancellation or would like to reschedule your Nilgiris getaway for alternative dates, please reach out to us directly.",
    noticeText:
      "Advance Payment Refund: If you made an online advance payment, our management team is processing your refund according to our policy. Please message our host on WhatsApp to share your UPI / bank account details.",
    footerQuote: "“Stay · Relax · Rejuvenate — Coonoor, The Nilgiris”",
    isActive: true,
  },
  checkout_review: {
    name: "Departure Thank You & Google Review",
    description: "Sent automatically to the guest after check-out thanking them and inviting a 5-star review.",
    subject: "Thank you for staying at VC Cottages! 🌿 ({{confirmationCode}})",
    preheader: "Vanakkam {{guestName}}! Thank you for choosing VC Cottages on Bengal 7 Acre, Coonoor. We would love your feedback!",
    badgeText: "🌿 Thank You For Visiting VC Cottages",
    headline: "Vanakkam {{guestName}},",
    bodyText:
      "We want to extend our heartfelt gratitude for choosing **VC Cottages** for your Nilgiris getaway. It was an absolute pleasure hosting you and your group.\n\nWe hope you returned home safely with wonderful memories of the crisp mountain air, rolling evening mist over the tea gardens, hot homemade breakfasts, and peaceful nights by the campfire.",
    noticeText:
      "🎁 Return Guest Privilege: Planning your next trip to Coonoor or Ooty? Message us directly on WhatsApp before booking to enjoy returning guest discounts and a complimentary evening bonfire!",
    footerQuote: "“A homely stay, peaceful vibes, relaxed moments amidst tea gardens & mist.”",
    isActive: true,
  },
  host_alert_booking: {
    name: "Host Alert: New Booking Placed",
    description: "Instant notification dispatched to the host's email when a new booking is placed on the site.",
    subject: "🛎️ New Booking Alert: {{confirmationCode}} — {{guestName}} ({{checkIn}} → {{checkOut}})",
    preheader: "New booking {{confirmationCode}} received for {{stayType}} from {{guestName}} ({{checkIn}} → {{checkOut}}).",
    badgeText: "🛎️ Host Alert: New Booking Placed",
    headline: "New Reservation: {{confirmationCode}}",
    bodyText:
      "A new guest reservation has been placed on the website. Please review the details below and verify the UPI transfer in your banking app before marking verified in the Host Dashboard.",
    noticeText:
      "Remember to cross-reference the guest's typed UTR reference against your actual bank statement or UPI notification.",
    footerQuote: "“VC Cottages Reception Operations”",
    isActive: true,
  },
  host_alert_inquiry: {
    name: "Host Alert: New Contact Inquiry",
    description: "Alert dispatched to the host when a visitor submits the contact form.",
    subject: "📬 New Website Inquiry from {{guestName}} ({{guestPhone}})",
    preheader: "New inquiry received from {{guestName}}: \"{{message}}\"",
    badgeText: "📬 Host Alert: New Website Inquiry",
    headline: "New Inquiry from {{guestName}}",
    bodyText:
      "A visitor submitted an inquiry through the VC Cottages website contact form. Please see their message and contact details below.",
    noticeText:
      "Tap the WhatsApp button below to instantly begin a chat with the guest.",
    footerQuote: "“VC Cottages Reception Operations”",
    isActive: true,
  },
};

/**
 * Replaces placeholders like `{{guestName}}` in text.
 */
export function interpolateString(
  template: string,
  variables: Record<string, string | number | null | undefined>
): string {
  if (!template) return "";
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
    const val = variables[key];
    if (val !== undefined && val !== null) {
      return String(val);
    }
    return "";
  });
}

/**
 * Converts basic markdown formatting (**bold**, \n newlines) to email-safe HTML.
 */
export function formatBodyHtml(text: string): string {
  if (!text) return "";
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const bolded = escaped.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  return bolded
    .split(/\n\n+/)
    .map((para) => `<p style="margin: 0 0 16px 0; font-size: 14.5px; line-height: 1.68; color: #ede5d8;">${para.replace(/\n/g, "<br/>")}</p>`)
    .join("");
}

/**
 * Retrieves the effective email template for a key (from DB if customized, or default fallback).
 */
export async function getEffectiveTemplate(key: string): Promise<EmailTemplateData> {
  const defaultTemplate = DEFAULT_EMAIL_TEMPLATES[key] || DEFAULT_EMAIL_TEMPLATES.booking;

  try {
    const dbTemplate = await db.emailTemplate.findUnique({
      where: { key },
    });

    if (dbTemplate) {
      return {
        key,
        name: dbTemplate.name || defaultTemplate.name,
        description: dbTemplate.description || defaultTemplate.description,
        subject: dbTemplate.subject || defaultTemplate.subject,
        preheader: dbTemplate.preheader ?? defaultTemplate.preheader,
        badgeText: dbTemplate.badgeText ?? defaultTemplate.badgeText,
        headline: dbTemplate.headline ?? defaultTemplate.headline,
        bodyText: dbTemplate.bodyText || defaultTemplate.bodyText,
        noticeText: dbTemplate.noticeText ?? defaultTemplate.noticeText,
        footerQuote: dbTemplate.footerQuote ?? defaultTemplate.footerQuote,
        isActive: dbTemplate.isActive,
      };
    }
  } catch (error) {
    console.error(`Error loading email template ${key} from db:`, error);
  }

  return {
    key,
    ...defaultTemplate,
  };
}

/**
 * Sample variables for live preview & test email sending.
 */
export function getSampleTemplateVariables(): Record<string, string> {
  const checkIn = new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10);
  const checkOut = new Date(Date.now() + 86400000 * 9).toISOString().slice(0, 10);

  return {
    guestName: "Arun Ramanathan",
    guestEmail: "arun.ramanathan@example.com",
    guestPhone: "+91 98401 23456",
    confirmationCode: "VC-8942-BENGAL",
    stayType: "The Entire Villa (5 Bedrooms)",
    roomType: "Ground Floor Deluxe Bedroom",
    checkIn: formatDateShort(checkIn),
    checkOut: formatDateShort(checkOut),
    nights: "2",
    guests: "8",
    totalAmount: formatINR(50000),
    amountPaid: formatINR(12500),
    amountDue: formatINR(37500),
    paymentPlan: "25% Advance",
    paymentStatus: "Verified",
    upiRef: "512498762341",
    cancellationReason: "Dates rescheduled due to travel change",
    specialRequests: "Arriving around 6 PM; request evening campfire and early tea.",
    message: "Hello! We are looking to book the entire stone villa for 10 family members. Could you confirm if breakfast is included for all guests?",
    reviewUrl: "https://www.google.com/maps/search/?api=1&query=VC+Cottages+Coonoor",
    cottageAddress: COTTAGE.address,
    cottagePhone: COTTAGE.phone,
    cottageEmail: COTTAGE.email,
  };
}

