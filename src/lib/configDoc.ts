// ─── Website Configuration sheet — the client-facing, non-technical list of
// ─── everything the site shows & does. Rendered on #/config where the owner
// ─── can review each setting, type a change or pick an option, and SAVE.

export type ConfigItem = {
  key: string;
  label: string;
  current: string;
  note?: string;
  tag?: "QUICK" | "FEATURE";
  type: "text" | "textarea" | "choice";
  options?: string[]; // for choice items
  placeholder?: string;
};

export type ConfigSection = {
  id: string;
  title: string;
  intro?: string;
  items: ConfigItem[];
};

export const CONFIG_SECTIONS: ConfigSection[] = [
  {
    id: "brand",
    title: "Brand & names",
    intro: "What visitors read first — on every page.",
    items: [
      {
        key: "brand.name",
        label: "Website name (top-left & browser tab)",
        current: "VC Cottages",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "brand.subtitle",
        label: "Sub-title under the name",
        current: "Coonoor · The Nilgiris",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "brand.tagline",
        label: "Tagline (home page headline)",
        current: "A Homely Stay · Peaceful Vibes · Relaxed Moments",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "brand.intro",
        label: "One-paragraph introduction (home + cottage page)",
        current:
          "Set on a quiet lane at 1,850 m above sea level on Bengal 7 Acre, just past the Bengal Tea Factory in Coonoor… (full text on the home page)",
        tag: "QUICK",
        type: "textarea",
      },
      {
        key: "brand.badge",
        label: "Property type badge",
        current: "5-bedroom retreat · all attached baths",
        tag: "QUICK",
        type: "text",
      },
    ],
  },
  {
    id: "contact",
    title: "Contact details",
    intro: "Used on every page, on all WhatsApp buttons and in the footer.",
    items: [
      {
        key: "contact.whatsapp",
        label: "WhatsApp number (every “Chat with Reception” button)",
        current: "+91 94893 92414",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "contact.phone",
        label: "Primary phone (click-to-call)",
        current: "+91 94893 92414",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "contact.altPhone",
        label: "Alternate phone",
        current: "+91 94423 69384",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "contact.email",
        label: "Email address",
        current: "vccottageooty@gmail.com",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "contact.address",
        label: "Full postal address",
        current: "Bengal 7 Acre, near Bengal Tea Factory, Coonoor, The Nilgiris, Tamil Nadu",
        tag: "QUICK",
        type: "textarea",
      },
      {
        key: "contact.map",
        label: "Map pin (Cottage & About pages)",
        current: "OpenStreetMap pin at 11.342329, 76.761467 (approx. property location)",
        note: "Paste a Google Maps link or exact coordinates to move the pin.",
        tag: "QUICK",
        type: "text",
      },
    ],
  },
  {
    id: "prices",
    title: "Prices",
    intro: "The numbers guests pay on the booking page.",
    items: [
      {
        key: "prices.roomNight",
        label: "Individual bedroom prices (5 rooms across 2 floors)",
        current:
          "Guests pick a floor, then a bedroom. Ground Floor ₹3,500/night — Tea View & Garden View (2 rooms) · First Floor ₹4,000/night — Mist View & Valley View balconies (2 rooms) · First Floor Master Suite ₹4,500/night (1 room). The rate follows the picked room; the exact room is confirmed by Reception at check-in (same floor & rate).",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "prices.villaNight",
        label: "Entire villa (all 5 bedrooms), per night",
        current:
          "₹25,000 — includes complimentary breakfast, bonfire evenings, extra beds (up to 20 members) and a free separate driver room",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "prices.extraMattress",
        label: "Extra mattress/bed in a booked bedroom, per night",
        current: "₹500 (for the child / 3rd guest). In villa mode extra beds are free.",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "prices.extraGuest",
        label: "Extra guest charges in villa mode",
        current:
          "None — the villa now takes up to 20 members on the base price, extra beds included free",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "prices.breakfast",
        label: "Breakfast",
        current:
          "COMPLIMENTARY for both individual bedroom bookings AND the entire villa — home-style Nilgiris breakfast, not charged anywhere on the site",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "prices.driverRoom",
        label: "Separate room for drivers",
        current:
          "FREE with every entire-villa booking — drivers get their own stay room on the property. Not included for single-bedroom bookings.",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "prices.villaInclusions",
        label: "What the ₹25,000 villa night includes",
        current:
          "Complimentary breakfast for everyone · bonfire evenings · extra beds (members up to 20) · separate stay room for drivers",
        tag: "QUICK",
        type: "textarea",
      },
      {
        key: "prices.extraFees",
        label: "Extra fees shown at checkout",
        current: "None — cleaning fee, service fee and taxes are all ₹0. The site says “All prices final — no extra taxes.”",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "prices.advancePercent",
        label: "Advance payment percentage (pay-now option)",
        current:
          "25% of the total, rounded to the nearest rupee — guests choose “Pay in full” or “25% advance, balance at check-in”",
        note: "Want a different split (e.g. 30%, or a flat ₹5,000)? Write it here.",
        tag: "QUICK",
        type: "text",
      },
    ],
  },
  {
    id: "guests",
    title: "Guest limits",
    intro: "Who can book what.",
    items: [
      {
        key: "guests.roomMax",
        label: "One bedroom — maximum occupancy",
        current: "2 adults + 1 child (3 guests total per room)",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "guests.villaIncluded",
        label: "Entire villa — guests included in the base price",
        current: "20 members — extra beds provided free",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "guests.villaMax",
        label: "Entire villa — absolute maximum",
        current: "20 members (plus a free separate room for drivers)",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "guests.childrenPets",
        label: "Children & house rules policy text",
        current: "Children are welcome — cot and high chair available. The terraced grounds have a few steps so toddlers need supervision outdoors. Pets are not permitted.",
        tag: "QUICK",
        type: "textarea",
      },
    ],
  },
  {
    id: "stay",
    title: "Stay rules — dates & times",
    items: [
      {
        key: "stay.checkIn",
        label: "Standard check-in time",
        current: "12:00 PM (noon)",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "stay.checkOut",
        label: "Standard check-out time",
        current: "11:00 AM",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "stay.minNights",
        label: "Minimum number of nights",
        current: "No minimum — 1-night stays are accepted for a bedroom or the whole villa (nothing about minimum stay is shown on the site)",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "stay.maxNights",
        label: "Maximum nights in one booking",
        current: "14 nights",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "stay.earlyCheckIn",
        label: "Early check-in / late check-out",
        current: "“Early check-in on request” on the Cottage page — handled by phone/WhatsApp. Check-out is standard 11:00 AM.",
        tag: "QUICK",
        type: "text",
      },
    ],
  },
  {
    id: "cancellation",
    title: "Cancellation & refunds",
    items: [
      {
        key: "cancel.policy",
        label: "Cancellation policy (checkout & Cottage page)",
        current:
          "Free cancellation up to 24 hours before check-in — 100% refund. Within 24 hours of check-in or no-show: non-refundable.",
        tag: "QUICK",
        type: "textarea",
      },
      {
        key: "cancel.refundMethod",
        label: "Refund method",
        current: "Not applicable in demo mode — when a live gateway is connected, refunds go back to the guest’s card via the gateway.",
        tag: "FEATURE",
        type: "text",
      },
    ],
  },
  {
    id: "payments",
    title: "Payments",
    intro: "How money is collected.",
    items: [
      {
        key: "payments.mode",
        label: "Payment mode",
        current:
          "UPI with manual verification — the guest pays vccottage@kbl by scanning the on-screen QR or tapping “Tap to pay” (opens GPay / PhonePe / Paytm), then types the UPI reference number (UTR). Reception checks each payment against the bank statement and marks it verified in the Host Dashboard.",
        note: "No gateway fees. If you later want automatic verification, we connect Razorpay or Stripe (needs bank account + gateway sign-up).",
        tag: "FEATURE",
        type: "text",
      },
      {
        key: "payments.upi",
        label: "Cottage UPI ID",
        current: "vccottage@kbl — shown on the payment step with QR code, copy button and Tap-to-pay link.",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "payments.options",
        label: "Payment options offered to the guest",
        current: "Guest picks at the payment step: “Pay in full” online, or “25% advance” online + balance at check-in.",
        tag: "QUICK",
        type: "choice",
        options: [
          "Keep both — full payment & 25% advance",
          "Only full payment online",
          "Only 25% advance, balance at check-in",
        ],
      },
      {
        key: "payments.after",
        label: "What happens after payment",
        current:
          "Booking saved instantly with the guest's UTR reference, confirmation code starting “ORM-” shown on screen with a “Verification pending” pill. Reception matches the UTR against the bank statement, marks the payment verified in the Host Dashboard and messages the guest on WhatsApp.",
        tag: "QUICK",
        type: "textarea",
      },
      {
        key: "payments.gst",
        label: "GST number",
        current: "GSTIN 33AIBPC7538GlZL — shown in the footer, on the payment step and on the booking confirmation.",
        tag: "QUICK",
        type: "text",
      },
    ],
  },
  {
    id: "flow",
    title: "The booking flow",
    intro: "What the guest experiences, step by step.",
    items: [
      {
        key: "flow.steps",
        label: "Current flow",
        current:
          "1. Choose mode (bedroom / entire villa) → 2. Pick a floor (Ground / First), then a bedroom → 3. Pick dates on live calendar → 4. Guests → 5. Price quote → 6. Guest details → 7. Taxi popup → 8. Payment (full or 25% advance) → 9. Confirmation with ORM-code.",
        type: "text",
      },
      {
        key: "flow.modeNames",
        label: "Mode names & descriptions",
        current:
          "“A private bedroom — pick a floor (Ground: Tea View & Garden View ₹3,500 · First: Mist View & Valley View ₹4,000 · Master Suite ₹4,500), then your bedroom” · “The entire villa — all 5 bedrooms, bonfire corner & 360° view deck to yourselves; up to 20 members, breakfast, bonfire, extra beds & free driver room included”",
        tag: "QUICK",
        type: "textarea",
      },
      {
        key: "flow.specialRequests",
        label: "Special-requests box on the details step",
        current: "Optional, free text, saved with the booking (anniversary setup, pickup, diet, early check-in…).",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "flow.emailConfirmation",
        label: "Email confirmation to the guest",
        current: "Not sent — the code is shown on screen. Can be added with your email account.",
        tag: "FEATURE",
        type: "choice",
        options: ["Keep as is (no email)", "Yes — add email confirmations"],
      },
    ],
  },
  {
    id: "calendar",
    title: "Calendar & availability",
    items: [
      {
        key: "calendar.blocking",
        label: "How dates get blocked",
        current:
          "Automatic: a bedroom booking blocks that night in room mode; a villa booking blocks all 5 bedrooms. You can also block dates manually from the Host Login.",
        type: "text",
      },
      {
        key: "calendar.window",
        label: "How far ahead guests can book",
        current: "Calendar shows 2 months at a time and scrolls ahead · bookings up to 14 nights.",
        tag: "QUICK",
        type: "text",
      },
    ],
  },
  {
    id: "host",
    title: "Host dashboard (admin panel) — keep private",
    items: [
      {
        key: "host.passcode",
        label: "Host passcode",
        current: "•••••••• (Configured via HOST_PASSCODE environment variable)",
        note: "Managed securely in server environment variables. Contact technical support to rotate.",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "host.columns",
        label: "Bookings table shows",
        current:
          "Confirmation code · guest name & phone · dates · NIGHTS count · Room or Villa · guests · amount (paid now / due at check-in) · status · cancel/reinstate.",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "host.more",
        label: "Anything else you want in the dashboard?",
        current: "Currently: bookings, block dates, inquiries, and the site-configuration requests you save on this page.",
        note: "e.g. export to Excel, check-in/check-out marks, email alerts — describe it here.",
        tag: "FEATURE",
        type: "textarea",
      },
    ],
  },
  {
    id: "amenities",
    title: "Amenities list (Cottage page)",
    intro: "Each line can be edited, renamed or removed.",
    items: [
      {
        key: "amenities.list",
        label: "Current 16 amenities",
        current:
          "1. Mountain & tea-plantation views  2. Free separate driver room (villa)  3. Free Wi-Fi 40 Mbps  4. TV in every bedroom  5. Home-style cook on request  6. Free parking (2 cars)  7. Fully equipped kitchen  8. 5 bedrooms · 7 beds  9. 5 attached bathrooms · 24×7 hot water  10. Bonfire corner (included with villa)  11. Rooftop terrace 360°  12. Tea-plantation walking trail  13. Smoke-free & pet-free hygiene  14. Housekeeping & laundry  15. Board games & books  16. Caretaker on site (Murugan)",
        tag: "QUICK",
        type: "textarea",
        placeholder: "List the changes, e.g. “remove #15, rename #3 to …”",
      },
    ],
  },
  {
    id: "extras",
    title: "Extras (info only — paid at the property)",
    items: [
      { key: "extras.bbq", label: "BBQ / bonfire dinner pre-book", current: "₹800 per person", tag: "QUICK", type: "text" },
      { key: "extras.airport", label: "Airport pickup (Coimbatore)", current: "On request", tag: "QUICK", type: "text" },
      { key: "extras.station", label: "Coonoor station pickup", current: "Free", tag: "QUICK", type: "text" },
      { key: "extras.chocolate", label: "Homemade chocolate", current: "“Always on the house”", tag: "QUICK", type: "text" },
      { key: "extras.walk", label: "Guided tea-estate walk", current: "7 AM, most mornings", tag: "QUICK", type: "text" },
    ],
  },
  {
    id: "taxis",
    title: "Taxi & transfers (additional cost)",
    intro: "Booked through Reception — fares are paid directly to the driver, never charged online.",
    items: [
      {
        key: "taxis.services",
        label: "Taxi services offered",
        current:
          "1. Station & bus-stand transfers — Coimbatore, Mettupalayam, Coonoor and Ooty railway stations & bus stands (fare on request)  2. Coimbatore Airport transfer — on request  3. Local sightseeing trips — Ooty town & lake, Doddabetta peak, tea factory, toy-train points (fare on request)  4. Full-day taxi at disposal — approx. 8 hrs / 80 km (fare on request)",
        note: "Send the exact fares any time and we'll publish them instead of “On request”.",
        tag: "QUICK",
        type: "textarea",
      },
      {
        key: "taxis.payment",
        label: "How taxis are booked & paid",
        current:
          "Guests can tick taxis during booking (details step) or ask on WhatsApp. Reception confirms the fare on WhatsApp; the driver is paid cash/UPI at the property. Coonoor railway-station pickup stays free for staying guests.",
        tag: "QUICK",
        type: "text",
      },
    ],
  },
  {
    id: "appearance",
    title: "Appearance",
    items: [
      {
        key: "appearance.brand",
        label: "Brand look",
        current:
          "Two looks, guest's choice remembered: “Royal Gold” (default — champagne, metallic gold & bronze, matches the VG Cottage logo) and “Classic” (the original deep-green hill look). A crown/trees toggle in the header switches between them.",
        tag: "QUICK",
        type: "choice",
        options: [
          "Royal Gold default with toggle",
          "Classic green default with toggle",
          "Royal Gold only — remove the toggle",
        ],
      },
      {
        key: "appearance.theme",
        label: "Light / dark mode",
        current:
          "Light by default — a moon/sun toggle in the header switches dark mode; the visitor's choice is remembered on their device. Works together with the brand toggle (4 combinations).",
        tag: "QUICK",
        type: "choice",
        options: ["Keep light default with toggle", "Open dark by default", "Remove the toggle (always light)"],
      },
    ],
  },
  {
    id: "photos",
    title: "Photos",
    intro: "All 22 original photos you shared are on the site.",
    items: [
      {
        key: "photos.heroDefault",
        label: "Home page hero — default picture",
        current: "Exterior.jpeg (the house on a Coonoor evening)",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "photos.heroHover",
        label: "Home page hero — picture on hover",
        current: "exterior-2.jpeg (evening light over the cottage & tea bushes)",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "photos.albums",
        label: "Gallery albums",
        current:
          "Two albums — ROOMS (Ground Floor Rooms · First Floor Rooms · Master Suite) and VILLA (Exterior · Living · Bedrooms · Bathrooms · Views & Outdoor). Send room-wise photos any time and they slot into the right floor.",
        tag: "QUICK",
        type: "textarea",
      },
      {
        key: "photos.panorama",
        label: "360° virtual tour",
        current:
          "Panoraven 360° tour on The Cottage page, right under the photos — poster shows the rooftop view deck; the tour loads when guests tap “Step inside in 360°”.",
        note: "Send a new Panoraven link any time to swap the tour.",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "photos.captions",
        label: "Photo captions",
        current: "Every photo has a caption in the gallery viewer.",
        note: "Send new wording any time — write photo name + new caption.",
        tag: "QUICK",
        type: "textarea",
      },
      {
        key: "photos.collage",
        label: "Home collage / Cottage mosaic order",
        current: "Exterior leads, then misty facade, living rooms, bedrooms…",
        note: "Name the photos you want first.",
        tag: "QUICK",
        type: "text",
      },
    ],
  },
  {
    id: "reviews",
    title: "Reviews & ratings",
    items: [
      {
        key: "reviews.rating",
        label: "Rating shown everywhere",
        current: "4.88 out of 5 · 96 reviews",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "reviews.googleReviewUrl",
        label: "Google Review URL",
        current: "https://www.google.com/maps/search/?api=1&query=VC+Cottages+Bengal+7+Acre+Coonoor",
        note: "Direct Google Maps or Place review link where customers submit Google reviews.",
        tag: "QUICK",
        type: "text",
      },
      {
        key: "reviews.texts",
        label: "Review texts",
        current: "6 sample reviews (Priya Sharma, Rohan Mehta…) — placeholders for demonstration.",
        note: "Replace with real ones: name + city + month + stars + text.",
        tag: "QUICK",
        type: "textarea",
      },
      {
        key: "reviews.badge",
        label: "“Booked 9× this month” badge",
        current: "Fixed display number (9) — can be changed or hidden.",
        tag: "QUICK",
        type: "text",
      },
    ],
  },
  {
    id: "pages",
    title: "Pages & house rules",
    items: [
      {
        key: "pages.list",
        label: "Pages the site has",
        current: "Home · The Cottage · Photo Gallery · Book Your Stay · About & Contact · Privacy & Policies. (Host tools are unlisted — direct links only.)",
        note: "Want any renamed, reordered or hidden? Write it here.",
        tag: "QUICK",
        type: "textarea",
      },
      {
        key: "rules.text",
        label: "House rules text (Cottage page)",
        current:
          "Standard check-in 12:00 PM · check-out 11:00 AM. Early check-in on request. Pets are not permitted. Smoking indoors not allowed. Quiet hours 10 PM – 7 AM. Parties in the outdoor sit-out area till 10 PM only.",
        tag: "QUICK",
        type: "textarea",
      },
    ],
  },
];

// helper: look up an item by key
export function configItemByKey(key: string): { item: ConfigItem; section: ConfigSection } | null {
  for (const section of CONFIG_SECTIONS) {
    const item = section.items.find((i) => i.key === key);
    if (item) return { item, section };
  }
  return null;
}
