"use client";

import { useStore } from "@/lib/store";
import { COTTAGE, EPASS_INFO, PROPERTY_MISTY, PROPERTY_BLOSSOM, whatsappLink } from "@/lib/cottage";
import {
  ArrowLeft, ShieldCheck, CalendarClock, ScrollText, Home, ReceiptIndianRupee, CarFront,
} from "lucide-react";

// ─── Privacy & Policies — DPDP Act notice, cancellation, house rules, GST ───

const SECTIONS = [
  {
    id: "privacy",
    icon: ShieldCheck,
    title: "Privacy & your data",
    body: [
      <>
        <strong>What we collect.</strong> When you book, we ask for the name, email
        address and phone number of the lead guest, your dates and party size, and any
        special requests you type. Payment is made by you directly through UPI — we never
        see or store your bank details, UPI PIN, card numbers or passwords. The only
        payment information we keep is the UPI reference (UTR) number you enter so we can
        match your transfer in our bank statement.
      </>,
      <>
        <strong>Why we use it.</strong> Only to manage your stay: confirm the booking,
        contact you on WhatsApp or by phone about your trip, arrange breakfast, taxis and
        bonfire evenings, and keep basic records of who stayed when. This is done under
        India's Digital Personal Data Protection (DPDP) Act, 2023 — the data is used for
        the purpose you shared it for, and for nothing else.
      </>,
      <>
        <strong>What we don't do.</strong> We don't sell or share your personal details
        with advertisers or any third party for marketing. We don't run advertising or
        tracking cookies on this website — the only things stored on your device are your
        theme choice (light/dark) and language of convenience, which stay on your phone
        and never leave it.
      </>,
      <>
        <strong>Your rights.</strong> You can ask us at any time to confirm what details
        of yours we hold, correct them, or erase them (once your stay is complete and
        there is no legal record-keeping requirement, such as GST invoices for payments
        received). Write to <a className="underline underline-offset-2" href={`mailto:${COTTAGE.email}`}>{COTTAGE.email}</a> or
        message us on WhatsApp and we will action it within 30 days.
      </>,
    ],
  },
  {
    id: "cancellation",
    icon: CalendarClock,
    title: "Cancellation & refund policy",
    body: [
      <>
        <strong>Free cancellation up to 24 hours before check-in</strong> — full refund,
        no questions asked. Refunds are returned to the same UPI ID you paid from, usually
        within 5–7 working days.
      </>,
      <>
        <strong>Within 24 hours of check-in, and no-shows</strong> — the payment is
        non-refundable, because the rooms are held for you and can rarely be resold at
        short notice.
      </>,
      <>
        <strong>Early departure & date changes.</strong> If you cut the stay short, nights
        not used are not refunded. Date changes are free when we can — message us on
        WhatsApp and we will move your booking if the new dates are open.
      </>,
      <>
        <strong>If we cancel.</strong> In the rare event we cannot honour a confirmed
        booking (water damage, access issues), you get a full refund or a free move to
        other dates, whichever you prefer.
      </>,
    ],
  },
  {
    id: "house-rules",
    icon: Home,
    title: "House rules",
    body: [
      <>
        Check-in from {COTTAGE.checkInWindow} · check-out by {COTTAGE.checkOutTime}. Early
        check-in or late check-out is possible when the calendar allows — just ask.
      </>,
      <>
        This is a quiet residential lane — loud music or parties after 10 PM aren't
        allowed. The bonfire corner is lit by our caretaker only. Smoking is allowed
        outdoors; please not inside the bedrooms. Pets are not permitted on the property,
        and toddlers need supervision outdoors (the grounds are terraced with a few steps).
      </>,
      <>
        Visitors who are not part of the booked party can't stay overnight without prior
        intimation — the villa sleeps up to {PROPERTY_MISTY.maxGuests} adults at Royal Misty ({PROPERTY_BLOSSOM.maxGuests} adults at Royal Blossom) and local rules
        require us to keep a guest register.
      </>,
    ],
  },
  ...(EPASS_INFO.enabled
    ? [
        {
          id: "epass",
          icon: CarFront,
          title: "Nilgiris E-Pass & entry rules",
          body: [
            <>
              <strong>Mandatory for outstation vehicles.</strong> Under Madras High Court
              directives, all non-local tourist vehicles (cars, outstation cabs, vans &amp;
              two-wheelers) entering the Nilgiris must carry a free QR e-pass from the official
              portal{" "}
              <a
                className="underline underline-offset-2 font-semibold"
                href={EPASS_INFO.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {EPASS_INFO.officialDomain}
              </a>
              . One pass covers the vehicle for entry only — avoid third-party sites that charge
              a fee.
            </>,
            <>
              <strong>Exemptions.</strong> {EPASS_INFO.exemptions}
            </>,
            <>
              <strong>Checkposts &amp; tips.</strong> Save an offline screenshot of your QR
              code before climbing the ghat road (mobile signal can be weak). The main entry
              checkpost for Coonoor is Kallar. Peak-season daily vehicle caps, separate
              Kalhatti Ghat Road uphill slots, cash Green Tax (typically ₹50–₹150), and
              single-use plastic bans apply at foothill checkposts. Rules verified{" "}
              {EPASS_INFO.lastVerified}.
            </>,
          ],
        },
      ]
    : []),
  {
    id: "terms",
    icon: ScrollText,
    title: "Terms of booking",
    body: [
      <>
        A booking made on this website is a confirmed reservation once the UPI payment
        (full amount or 25% advance) has been received and verified by our Reception team
        against our bank statement. You will see a confirmation code on the website and
        receive a WhatsApp message from us within the hour.
      </>,
      <>
        Room assignment: in bedroom mode, the exact bedroom is assigned at check-in from
        the type you booked (ground floor / first floor / master suite). Rates shown are
        per night and include the complimentary home-style breakfast; no other taxes or
        hidden fees are added to your online payment. Taxi fares, extra meals and
        sightseeing are paid directly to the driver or cook — never online.
      </>,
      <>
        The rate you see is the rate you pay — we guarantee the best rate on direct
        bookings. If you find the same stay cheaper on another platform for the same dates
        and room type, message us and we will match it.
      </>,
    ],
  },
  {
    id: "gst",
    icon: ReceiptIndianRupee,
    title: "GST & invoices",
    body: [
      <>
        Our GSTIN is <span className="font-mono font-semibold">{COTTAGE.gstin}</span>{" "}
        (shown in the footer of every page). Your booking confirmation shows the amount
        paid and the balance due; a GST-compliant invoice can be issued on request — just
        share your company details on WhatsApp or email before or during your stay and we
        will email the invoice to you.
      </>,
    ],
  },
];

export default function PoliciesView() {
  const setView = useStore((s) => s.setView);

  return (
    <div className="anim-fade-up mx-auto max-w-3xl px-3 sm:px-6 py-8 sm:py-12 w-full max-w-full min-w-0 overflow-x-hidden">
      <button
        onClick={() => setView("home")}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-cocoa transition hover:text-bark"
      >
        <ArrowLeft className="h-4 w-4" /> Back to home
      </button>

      <h1 className="mt-4 font-display text-3xl font-semibold text-bark sm:text-4xl">
        Privacy &amp; Policies
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        The plain-language version — what we do with your details, how cancellations and
        refunds work, and the few house rules that keep this a home. Last updated December
        2026. Questions? <a href={whatsappLink("Hi VC Cottages! I have a question about your policies.")} target="_blank" rel="noreferrer" className="font-semibold text-pine underline underline-offset-2">WhatsApp us</a> any time.
      </p>

      <nav aria-label="Policy sections" className="mt-6 flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            onClick={(e) => {
              e.preventDefault();
              document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            className="rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-cocoa transition hover:border-gold/60 hover:text-bark"
          >
            {s.title}
          </a>
        ))}
      </nav>

      <div className="mt-8 space-y-6">
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          return (
            <section
              key={s.id}
              id={s.id}
              className="scroll-mt-24 rounded-2xl border border-border bg-card p-6 sm:p-7"
            >
              <h2 className="flex items-center gap-2.5 font-display text-xl font-semibold text-bark">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pine-soft text-pine">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                {s.title}
              </h2>
              <div className="mt-4 space-y-3.5 text-sm leading-relaxed text-cocoa [&_a]:text-pine [&_strong]:text-bark">
                {s.body.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <p className="mt-8 rounded-xl bg-sand/60 p-4 text-xs leading-relaxed text-cocoa">
        VC Cottages · {COTTAGE.address} · GSTIN {COTTAGE.gstin} · Phone{" "}
        {COTTAGE.phones.map((num, idx) => (
          <span key={num}>
            {idx > 0 ? " · " : ""}
            <a href={`tel:${num.replace(/\s/g, "")}`} className="underline underline-offset-2">
              {num}
            </a>
          </span>
        ))}{" "}
        · {COTTAGE.email}
      </p>
    </div>
  );
}
