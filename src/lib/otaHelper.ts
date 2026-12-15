import {
  AMENITIES,
  BRAND,
  FAQS,
  TAXI_NOTE,
  getProperty,
  type Property,
  type PropertyId,
  type RoomType,
} from "./cottage";
import {
  DEFAULT_PRICING,
  getDynamicExtraGuestFee,
  getDynamicExtraMattressFee,
  getDynamicRoomMaxGuests,
  getDynamicRoomRate,
  getDynamicVillaIncludedGuests,
  getDynamicVillaMaxGuests,
  getDynamicVillaRate,
  type PropertyPricingData,
} from "./pricingEngine";

export type OtaPlatformId =
  | "AGODA"
  | "BOOKING_COM"
  | "AIRBNB"
  | "MAKEMYTRIP"
  | "VRBO";

export interface OtaPlatformSpec {
  id: OtaPlatformId;
  name: string;
  shortName: string;
  extranetName: string;
  brandColor: string;
  defaultCommissionPct: number;
  commissionRangeLabel: string;
  supportsCommissionGst: boolean;
  titleMaxChars: number;
  pricingModelNote: string;
  gstNote: string;
  listingTips: string[];
  icalExportSteps: string[];
  icalImportSteps: string[];
  villaRoomSyncAdvice: string;
  photoOrderTip: string;
}

export const OTA_PLATFORMS: OtaPlatformSpec[] = [
  {
    id: "AGODA",
    name: "Agoda",
    shortName: "Agoda",
    extranetName: "Agoda YCS (Yield Control System)",
    brandColor: "#5C2D91",
    defaultCommissionPct: 18,
    commissionRangeLabel: "15% – 20%",
    supportsCommissionGst: true,
    titleMaxChars: 100,
    pricingModelNote:
      "Agoda YCS typically operates on a Sell-Inclusive (commission deducted from gross rate) or Reference Sell model. Include 18% GST on commission when estimating your net payout.",
    gstNote:
      "In India, check whether your Agoda tax setting applies 12% accommodation GST (≤ ₹7,500/night) or 18% (> ₹7,500/night) on top of or inside the sell rate.",
    listingTips: [
      "List Entire Villa and individual bedroom categories as separate room types under the same property or linked YCS listings.",
      "Highlight complimentary home-style breakfast, free driver accommodation (villa), and 24×7 hot water in key highlights.",
      "Set Exact Location pin near Bengal Tea Factory, Bengal 7 Acre, Coonoor so Agoda maps distance to Coonoor Station & Ooty accurately.",
    ],
    icalImportSteps: [
      "Log in to Agoda YCS (ycs.agoda.com) or Agoda Homes.",
      "Open Listings → Calendar → Calendar Sync (iCal) for the specific Entire Villa or Room listing.",
      "Click Import Calendar, paste the matching VC Cottages .ics URL below, and name it 'VC Cottages Direct'.",
    ],
    icalExportSteps: [
      "In the same Agoda Calendar Sync panel, click Export Calendar and copy the Agoda .ics link.",
      "Open VC Cottages Admin → OTA Channel Manager → Add Channel Feed.",
      "Select Agoda, assign Property + Mode (Entire Villa or specific Room Type), paste the URL, and click Save & Sync.",
    ],
    villaRoomSyncAdvice:
      "If you list individual rooms AND the entire villa on Agoda (YCS or Agoda Homes), paste the Entire Villa .ics into the Villa listing AND paste each physical room-unit .ics (--room--gf-1.ics, etc.) into its matching Room listing, AND connect EVERY Agoda listing's .ics export URL (both Villa and every Room) into VC Cottages Channel Manager so Agoda Room bookings block Entire Villa on VC Cottages & Booking.com and Villa bookings block all Agoda rooms.",
    photoOrderTip:
      "Lead with exterior villa dusk/day view, followed by mountain/tea-estate terrace view, living hall, bedrooms, attached bathrooms, and bonfire corner (min 15–20 photos).",
  },
  {
    id: "BOOKING_COM",
    name: "Booking.com",
    shortName: "Booking.com",
    extranetName: "Booking.com Extranet",
    brandColor: "#003580",
    defaultCommissionPct: 15,
    commissionRangeLabel: "15% – 18%",
    supportsCommissionGst: true,
    titleMaxChars: 100,
    pricingModelNote:
      "Booking.com charges commission (typically 15% in India) on the total stay price (including non-refundable add-ons) plus 18% GST on the commission invoice.",
    gstNote:
      "Configure VAT/GST rules in Extranet → Property → VAT/Tax/Charges (12% for room tariff ≤ ₹7,500/night, 18% for villa/room tariff > ₹7,500/night) so guests see clear tax totals.",
    listingTips: [
      "Booking.com supports multiple Room Types under one Property ID (e.g., Entire 5-BHK Villa + Deluxe Double + Super Deluxe Balcony + Royal Master Suite).",
      "Enable 'Breakfast Included' rate plan and set accurate child/extra-bed charges (₹500/night) matching VC Cottages.",
      "Avoid ALL CAPS or promotional words like 'Best Price' in property/room titles—Booking.com filters them.",
    ],
    icalImportSteps: [
      "Open Booking.com Extranet → Rates & Availability → Calendar → Sync calendars.",
      "Click 'Add calendar connection' (or Import calendar) for the matching room/villa unit.",
      "Paste the VC Cottages .ics URL below and choose two-way sync if prompted.",
    ],
    icalExportSteps: [
      "In Booking.com Extranet → Calendar → Sync calendars, copy your Booking.com .ics Export URL.",
      "Open VC Cottages Admin → OTA Channel Manager → Add Channel Feed.",
      "Choose Booking.com, select the matching Property and Mode (Villa or Room Type), paste the URL, and save.",
    ],
    villaRoomSyncAdvice:
      "Booking.com iCal sync works per 1-unit room/listing ID. If you sell both Entire Villa and Individual Rooms on Booking.com, Booking.com does NOT auto-close the Entire Villa when a single room is booked inside Booking.com (or vice versa). Connect BOTH Booking.com's Entire Villa .ics AND every Booking.com Room .ics in VC Cottages Channel Manager, and paste VC Cottages' Entire Villa .ics + per-room unit .ics (--room--gf-1.ics, etc.) back into Booking.com so VC Cottages automatically cross-blocks Villa ↔ Rooms across Our Site, Booking.com, and Agoda.",
    photoOrderTip:
      "Upload at least 24 high-res photos (min 2048px wide recommended): Exterior, Hero Valley View, each Bedroom + Attached Bath, Living/Dining, Terrace & Bonfire.",
  },
  {
    id: "AIRBNB",
    name: "Airbnb",
    shortName: "Airbnb",
    extranetName: "Airbnb Hosting Dashboard",
    brandColor: "#FF5A5F",
    defaultCommissionPct: 15,
    commissionRangeLabel: "15% Host-Only (or 3% Split-Fee)",
    supportsCommissionGst: true,
    titleMaxChars: 50,
    pricingModelNote:
      "Airbnb uses either Host-Only Fee (~14–15% deducted from your payout, zero guest service fee) or Split Fee (~3% host deduction + ~14.2% charged to guest on top). Toggle the preset in the calculator below.",
    gstNote:
      "Airbnb collects and remits GST/TCS per Indian compliance rules depending on your PAN/GSTIN profile; ensure GSTIN 33AIBPC7538G1ZL is added in Payouts & Taxes.",
    listingTips: [
      "Airbnb strictly caps listing titles at 50 characters—keep titles punchy with location + view + highlight (e.g., '5BR Misty Tea-Estate Villa · Coonoor').",
      "Create one listing for Entire Villa and separate listings for room types, then link their calendars on Airbnb AND via VC Cottages .ics feeds.",
      "Add Wi-Fi speed test (40 Mbps), workspace details, and free driver room in 'Guest access' & 'Other things to note'.",
    ],
    icalImportSteps: [
      "Open Airbnb Hosting → Listings → select listing → Availability → Calendar sync → Import calendar.",
      "Paste the matching VC Cottages .ics URL below and label it 'VC Cottages'.",
    ],
    icalExportSteps: [
      "In Airbnb Availability → Calendar sync → Export calendar, copy the .ics URL.",
      "Paste it into VC Cottages Admin → OTA Channel Manager → Add Channel Feed.",
      "Repeat for your Entire Villa listing and each Individual Room listing.",
    ],
    villaRoomSyncAdvice:
      "Airbnb's built-in 'Link calendars' feature ONLY links parent-child listings cleanly in some setups. Connecting every Airbnb listing (Villa + each Room) to VC Cottages' matching .ics feed keeps website direct bookings and all OTAs aligned.",
    photoOrderTip:
      "First 5 photos appear in the Airbnb search collage: #1 Exterior/Dusk, #2 Valley/Tea View Deck, #3 Living Hall, #4 Master/Balcony Bedroom, #5 Bonfire/Garden.",
  },
  {
    id: "MAKEMYTRIP",
    name: "MakeMyTrip / Goibibo",
    shortName: "MMT / Goibibo",
    extranetName: "MMT Connect / InGo-MMT Extranet",
    brandColor: "#EB2026",
    defaultCommissionPct: 20,
    commissionRangeLabel: "18% – 22%",
    supportsCommissionGst: true,
    titleMaxChars: 80,
    pricingModelNote:
      "MakeMyTrip & Goibibo share one InGo-MMT Extranet and commonly charge 18%–22% commission plus 18% GST on commission (plus 1% TCS / Sec 194-O TDS where applicable).",
    gstNote:
      "MMT enforces Indian Hotel GST slabs strictly: 12% GST for sell tariff ₹1,001–₹7,500/night and 18% GST above ₹7,500/night. Keep Entire Villa GSTIN 33AIBPC7538G1ZL active in Finance.",
    listingTips: [
      "Set up both 'Homestay/Villa' inventory (Entire Villa) and room categories under InGo-MMT.",
      "Keep 'Complimentary Breakfast' tagged in Meal Plans (CP Plan) so guests see high value vs room-only competitors.",
      "Double-check MMT promotional discounts (GoCash / MMT Black) so stacked promos don't undercut your net floor.",
    ],
    icalImportSteps: [
      "In InGo-MMT Extranet, open Inventory / Rates & Availability → Channel / Calendar Sync (if enabled for homestays) or contact your MMT account manager to enable iCal.",
      "Paste the VC Cottages .ics URL for the matching Villa or Room category.",
    ],
    icalExportSteps: [
      "Copy the MMT/Goibibo iCal export link from Extranet (if available for your homestay plan) and add it in VC Cottages Channel Manager.",
      "If iCal export is unavailable on your MMT tier, record MMT bookings via 'New Reservation' (source: MAKEMYTRIP) immediately upon confirmation email.",
    ],
    villaRoomSyncAdvice:
      "Because MMT promotional coupons can auto-apply, set a 5%–8% Direct-Advantage buffer above your website price so VC Cottages Direct remains your best deal.",
    photoOrderTip:
      "Upload clear landscape photos (16:9 / 4:3) covering Building Exterior, Each Room Category, Bathrooms, Dining/Kitchen, and Parking/Tea Estate.",
  },
  {
    id: "VRBO",
    name: "Vrbo / Expedia",
    shortName: "Vrbo",
    extranetName: "Vrbo Owner Dashboard",
    brandColor: "#002F6C",
    defaultCommissionPct: 15,
    commissionRangeLabel: "15% (or 8% Pay-per-booking + Payment fee)",
    supportsCommissionGst: true,
    titleMaxChars: 80,
    pricingModelNote:
      "Vrbo works best for Entire Villa family/group bookings; commission + payment processing typically nets ~10%–15% total deduction.",
    gstNote:
      "List Entire Villa rates clearly inclusive/exclusive of applicable Indian GST and specify extra adult fees above included occupancy.",
    listingTips: [
      "Vrbo specializes in entire-home stays—list Entire Villa (5-BHK Misty & 4-BHK Blossom) rather than single rooms.",
      "Emphasize family-friendly capacity (up to 15 adults at Misty / 16 at Blossom), step-free ground-floor bedrooms, and free driver quarters.",
    ],
    icalImportSteps: [
      "In Vrbo Dashboard → Calendar → Import & Export → Import Calendar.",
      "Paste your VC Cottages Entire Villa .ics URL and sync.",
    ],
    icalExportSteps: [
      "In Vrbo Calendar → Import & Export → Export Calendar, copy the .ics link.",
      "Add it under VC Cottages → OTA Channel Manager with platform Vrbo.",
    ],
    villaRoomSyncAdvice:
      "Use the Entire Villa .ics feed only—Vrbo automatically blocks the entire home whenever any individual room is booked on VC Cottages.",
    photoOrderTip:
      "Lead with wide exterior + family gathering areas + valley terrace photos to appeal to multi-family vacationers.",
  },
];

export function getOtaPlatform(id: OtaPlatformId): OtaPlatformSpec {
  return OTA_PLATFORMS.find((p) => p.id === id) ?? OTA_PLATFORMS[0];
}

export interface MarkupCalculationInput {
  directNetRate: number;
  commissionPct: number;
  includeCommissionGst: boolean; // +18% GST on the OTA commission itself
  includeTdsHold: boolean; // +1% TDS / TCS holdback awareness
  directAdvantagePct: number; // extra % markup so direct site stays cheaper
  roundingStep: 1 | 50 | 100;
}

export interface MarkupCalculationResult {
  directNetRate: number;
  targetNetPayout: number;
  effectiveCommissionPct: number;
  totalDeductionPct: number;
  recommendedListPrice: number;
  commissionAmount: number;
  commissionGstAmount: number;
  tdsAmount: number;
  netPayout: number;
  markupAmount: number;
  markupPercent: number;
  guestDirectSavings: number;
  indianHotelGstSlab: "12%" | "18%";
}

export function roundToStep(value: number, step: 1 | 50 | 100): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (step === 1) return Math.ceil(value);
  return Math.ceil(value / step) * step;
}

/**
 * Computes the gross OTA listing price required so that after platform commission,
 * 18% GST on commission (optional), and 1% TDS/TCS (optional), the host nets
 * at least directNetRate * (1 + directAdvantagePct / 100).
 */
export function calculateOtaMarkup(
  input: MarkupCalculationInput
): MarkupCalculationResult {
  const directNetRate = Math.max(0, Number(input.directNetRate) || 0);
  const commissionPct = Math.min(45, Math.max(0, Number(input.commissionPct) || 0));
  const directAdvantagePct = Math.min(
    50,
    Math.max(0, Number(input.directAdvantagePct) || 0)
  );

  const targetNetPayout = Math.round(
    directNetRate * (1 + directAdvantagePct / 100)
  );
  const effectiveCommissionPct = input.includeCommissionGst
    ? commissionPct * 1.18
    : commissionPct;
  const tdsPct = input.includeTdsHold ? 1 : 0;
  const totalDeductionPct = Math.min(85, effectiveCommissionPct + tdsPct);
  const deductionRatio = totalDeductionPct / 100;

  const rawListPrice =
    deductionRatio < 0.99 ? targetNetPayout / (1 - deductionRatio) : targetNetPayout;
  const recommendedListPrice = roundToStep(rawListPrice, input.roundingStep);

  const commissionAmount = Math.round(
    recommendedListPrice * (commissionPct / 100)
  );
  const commissionGstAmount = input.includeCommissionGst
    ? Math.round(commissionAmount * 0.18)
    : 0;
  const tdsAmount = input.includeTdsHold
    ? Math.round(recommendedListPrice * 0.01)
    : 0;

  const netPayout =
    recommendedListPrice - commissionAmount - commissionGstAmount - tdsAmount;
  const markupAmount = Math.max(0, recommendedListPrice - directNetRate);
  const markupPercent =
    directNetRate > 0 ? Math.round((markupAmount / directNetRate) * 1000) / 10 : 0;
  const guestDirectSavings = Math.max(0, recommendedListPrice - directNetRate);
  const indianHotelGstSlab = recommendedListPrice > 7500 ? "18%" : "12%";

  return {
    directNetRate,
    targetNetPayout,
    effectiveCommissionPct: Math.round(effectiveCommissionPct * 100) / 100,
    totalDeductionPct: Math.round(totalDeductionPct * 100) / 100,
    recommendedListPrice,
    commissionAmount,
    commissionGstAmount,
    tdsAmount,
    netPayout,
    markupAmount,
    markupPercent,
    guestDirectSavings,
    indianHotelGstSlab,
  };
}

export interface ListingKitOutput {
  titles: { label: string; text: string; length: number; withinLimit: boolean }[];
  subtitle: string;
  description: string;
  spaceBreakdown: string;
  amenitiesChecklist: string;
  houseRulesAndPolicies: string;
  directionsAndTax: string;
  fullMarkdownPack: string;
}

export function buildListingKit(options: {
  propertyId: PropertyId;
  mode: "villa" | "room";
  roomTypeId?: string;
  platformId: OtaPlatformId;
  pricingConfig?: Record<PropertyId, PropertyPricingData> | null;
  siteUrl: string;
}): ListingKitOutput {
  const { propertyId, mode, roomTypeId, platformId, pricingConfig, siteUrl } =
    options;
  const prop: Property = getProperty(propertyId);
  const platform = getOtaPlatform(platformId);
  const roomType: RoomType | undefined =
    mode === "room"
      ? prop.roomTypes.find((r) => r.id === roomTypeId) ?? prop.roomTypes[0]
      : undefined;

  const villaRate = getDynamicVillaRate(propertyId, pricingConfig);
  const villaIncluded = getDynamicVillaIncludedGuests(propertyId, pricingConfig);
  const villaMax = getDynamicVillaMaxGuests(propertyId, pricingConfig);
  const extraGuestFee = getDynamicExtraGuestFee(propertyId, pricingConfig);
  const extraMattressFee = getDynamicExtraMattressFee(propertyId, pricingConfig);
  const roomMax = getDynamicRoomMaxGuests(propertyId, pricingConfig);
  const roomRate = roomType
    ? getDynamicRoomRate(propertyId, roomType.id, pricingConfig)
    : 0;

  const isMisty = propertyId === "ooty-royal-misty";
  const shortPlace = "Coonoor · The Nilgiris";

  const rawTitles =
    mode === "villa"
      ? isMisty
        ? [
            {
              label: "Concise (Airbnb 50-char friendly)",
              text: "5BR Misty Tea-Estate Villa · Coonoor",
            },
            {
              label: "Descriptive (Booking.com / Agoda)",
              text: `${prop.name} — Private 5-BHK Tea Estate Villa with Rooftop View & Breakfast`,
            },
            {
              label: "Family / Group Highlight",
              text: `${prop.name} · 5BR Hilltop Sanctuary (Up to ${villaMax} Adults) · Coonoor`,
            },
          ]
        : [
            {
              label: "Concise (Airbnb 50-char friendly)",
              text: "4BR Royal Blossom Garden Villa · Coonoor",
            },
            {
              label: "Descriptive (Booking.com / Agoda)",
              text: `${prop.name} — Private 4-BHK Garden Villa with Valley Balconies & Breakfast`,
            },
            {
              label: "Family / Group Highlight",
              text: `${prop.name} · 4BR Tea-Garden Villa (Up to ${villaMax} Adults) · Coonoor`,
            },
          ]
      : [
          {
            label: "Concise (Airbnb 50-char friendly)",
            text: `${roomType?.label || "Private Bedroom"} · ${prop.shortName}`.slice(
              0,
              50
            ),
          },
          {
            label: "Descriptive (Booking.com / Agoda)",
            text: `${roomType?.label} at ${prop.name} · Attached Bath & Breakfast Included`,
          },
          {
            label: "View & Comfort Highlight",
            text: `${roomType?.label} · Tea-Estate & Valley Views · Coonoor (${prop.shortName})`,
          },
        ];

  const titles = rawTitles.map((t) => ({
    ...t,
    length: t.text.length,
    withinLimit: t.text.length <= platform.titleMaxChars,
  }));

  const subtitle =
    mode === "villa"
      ? `${prop.bedrooms}-Bedroom Private Hilltop Villa (${villaIncluded}–${villaMax} Adults) · Attached Baths · Complimentary Breakfast & Bonfire`
      : `${roomType?.label} (${roomType?.count} unit${(roomType?.count || 1) > 1 ? "s" : ""}) at ${prop.name} · Attached Bath · Free Breakfast`;

  const floorLines = prop.floors
    .map((f) => {
      const roomList = f.rooms
        .map((r) => `  • ${r.label} (${r.bed || "Double Bed"}) — ${r.detail}`)
        .join("\n");
      return `${f.label} (${f.tagline}):\n${roomList}`;
    })
    .join("\n\n");

  const description =
    mode === "villa"
      ? [
          `Welcome to ${prop.name} — a peaceful ${prop.bedrooms}-bedroom hilltop sanctuary located at ${prop.location} (${prop.region}), ~1,850 m above sea level.`,
          "",
          prop.description,
          "",
          "What makes this stay special:",
          `• Private ${prop.bedrooms}-bedroom entire villa (${prop.baths} attached bathrooms with 24×7 hot water) — ideal for families, reunions, and workations.`,
          `• Complimentary home-style Nilgiris breakfast included every morning for staying guests.`,
          `• Cozy bonfire corner lit by our caretaker in the evenings (included with entire-villa bookings).`,
          `• Free separate driver accommodation on premises + free on-site parking.`,
          `• High-speed 40 Mbps fibre Wi-Fi with power backup, wall-mounted TVs, and room heaters.`,
          `• Direct access to misty tea-estate walking trails (10 mins from Coonoor Railway Station, 20 mins from Ooty).`,
          "",
          `Direct Booking Reference: ${siteUrl}`,
        ].join("\n")
      : [
          `Stay in our ${roomType?.label} at ${prop.name} (${prop.location}, ${shortPlace}).`,
          "",
          `${roomType?.detail}. All bedrooms at ${prop.shortName} feature an attached private bathroom with 24×7 hot water, room heater, wall-mounted TV, and premium linen.`,
          "",
          "Included with your room stay:",
          "• Complimentary home-style breakfast each morning.",
          "• Access to shared living/dining lounge, garden sit-outs, and terrace view deck.",
          "• 40 Mbps Wi-Fi with power backup + free on-site parking.",
          "• Home-style lunch/dinner & evening bonfire available on request through our 24/7 caretaker.",
          `• Base occupancy: 2 adults per bedroom (up to ${roomMax} adults with extra mattress at ₹${extraMattressFee}/night direct baseline).`,
        ].join("\n");

  const spaceBreakdown =
    mode === "villa"
      ? [
          `Property: ${prop.name} (${prop.propertyType})`,
          `Bedrooms: ${prop.bedrooms} | Beds: ${prop.beds} | Attached Bathrooms: ${prop.baths}`,
          `Standard Included Adults: ${villaIncluded} | Maximum Capacity: ${villaMax} adults (Extra adult: ₹${extraGuestFee}/night direct baseline)`,
          `Direct Baseline Rate: ₹${villaRate.toLocaleString("en-IN")}/night`,
          "",
          floorLines,
        ].join("\n")
      : [
          `Property: ${prop.name}`,
          `Room Category: ${roomType?.label} (Inventory count: ${roomType?.count} bedroom${(roomType?.count || 1) > 1 ? "s" : ""})`,
          `Details: ${roomType?.detail}`,
          `Included Adults: 2 | Max Adults per Room: ${roomMax} (Extra mattress: ₹${extraMattressFee}/night direct baseline)`,
          `Direct Baseline Rate: ₹${roomRate.toLocaleString("en-IN")}/night`,
          "",
          "All Room Categories at this Property:",
          ...prop.roomTypes.map(
            (rt) =>
              `• ${rt.label} (${rt.count} unit${rt.count > 1 ? "s" : ""}): ${rt.detail}`
          ),
        ].join("\n");

  const amenitiesChecklist = AMENITIES.map(
    (a) => `✓ ${a.label}${a.note ? ` — ${a.note}` : ""}`
  ).join("\n");

  const cancellationFaq = FAQS.find((f) =>
    f.q.toLowerCase().includes("cancellation")
  );
  const houseRulesAndPolicies = [
    `Check-in: From ${prop.checkInWindow}`,
    `Check-out: By ${prop.checkOutTime}`,
    `Cancellation Policy: ${
      cancellationFaq?.a ||
      "Free cancellation up to 24 hours before check-in; within 24 hours and no-shows are non-refundable."
    }`,
    "",
    "House Rules:",
    "• Quiet residential hillside lane — no loud music or parties after 10:00 PM.",
    "• Smoking is permitted outdoors only; strictly smoke-free interiors.",
    "• Pets are not permitted (to maintain an allergen-free environment).",
    "• Bonfire is lit and supervised by our caretaker only.",
    "• Valid government photo ID required at check-in for all adult guests.",
    `• Non-staying visitors cannot stay overnight without prior host approval (max ${mode === "villa" ? villaMax : roomMax} adults).`,
  ].join("\n");

  const directionsAndTax = [
    `Brand / Legal Name: ${BRAND.name} (${prop.name})`,
    `Full Address: ${prop.address}`,
    `Landmark: Near Bengal Tea Factory, Bengal 7 Acre, Coonoor`,
    `GPS Coordinates: 11.342329, 76.761467`,
    `Distances: Coonoor Railway Station ~10 mins (free pickup for staying guests) · Ooty Town ~20 mins via NH181 · Coimbatore Airport ~70 km (2.5–3 hrs)`,
    `GSTIN: ${BRAND.gstin}`,
    `Reception Phone / WhatsApp: ${BRAND.phone} (WhatsApp) / ${BRAND.phones.slice(1).join(" / ")}`,
    `Host Email: ${BRAND.email}`,
    `Official Direct Website: ${siteUrl}`,
    `Taxi / Transfer Note: ${TAXI_NOTE}`,
  ].join("\n");

  const fullMarkdownPack = [
    `# ${platform.name} Listing Kit — ${prop.name} (${mode === "villa" ? "Entire Villa" : roomType?.label})`,
    "",
    "## Suggested Titles",
    ...titles.map((t) => `- **${t.label}** (${t.length}/${platform.titleMaxChars} chars): ${t.text}`),
    "",
    "## Subtitle / Highlight",
    subtitle,
    "",
    "## Full Description",
    description,
    "",
    "## Room & Bed Breakdown",
    spaceBreakdown,
    "",
    "## Amenities Checklist",
    amenitiesChecklist,
    "",
    "## House Rules & Policies",
    houseRulesAndPolicies,
    "",
    "## Location, Contact & Tax Info",
    directionsAndTax,
  ].join("\n");

  return {
    titles,
    subtitle,
    description,
    spaceBreakdown,
    amenitiesChecklist,
    houseRulesAndPolicies,
    directionsAndTax,
    fullMarkdownPack,
  };
}

/**
 * Helper to look up default baseline fallback config safely.
 */
export function getBaselinePricing(
  propertyId: PropertyId,
  pricingConfig?: Record<PropertyId, PropertyPricingData> | null
): PropertyPricingData {
  return pricingConfig?.[propertyId] ?? DEFAULT_PRICING[propertyId];
}
