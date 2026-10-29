// ─── Ooty Royal Mist Retreat — property profile, pricing engine & shared helpers ───

export const COTTAGE = {
  name: "Ooty Royal Mist Retreat",
  tagline: "A Homely Stay · Peaceful Vibes · Relaxed Moments",
  location: "Bengal 7 Acra, Near Begal Tea Factory, Coonoor",
  region: "Coonoor, The Nilgiris",
  description:
    "Set on a quiet lane at 1,850 m above sea level on Bengal 7 Acre, just past the Begal Tea Factory in Coonoor, Ooty Royal Mist Retreat is a homely hill retreat wrapped in greenery. All five comfortable bedrooms come with their own attached bathroom and toilet, and open onto mountain and tea-garden views — mist rolls over the balcony almost every evening, and the bonfire corner keeps chilly Nilgiris nights warm. Book a single bedroom from ₹3,500 a night, or take the whole villa for ₹25,000 a night with breakfast included — a homely stay with peaceful vibes and relaxed moments, where nature feels like home.",
  propertyType: "5-bedroom retreat · all attached baths",
  bedrooms: 5,
  beds: 7,
  baths: 5,
  maxGuests: 15,
  includedGuests: 10,
  minNights: 1,
  minNightsRoom: 1,
  maxNights: 14,
  rating: 4.88,
  reviewCount: 96,
  bookedTimesThisMonth: 9,
  responseTime: "within an hour",
  host: {
    name: "Reception",
    initials: "R",
    joined: "Hosting since 2021",
    bio: "Our front-desk Reception team looks after everything at Ooty Royal Mist Retreat — check-in and check-out, breakfast menus, bonfire evenings, pickups from Coonoor station and honest local tips on tea stalls, toy-train timings and mist-view points only locals know. Message us on WhatsApp any time; a real person answers, usually within the hour.",
  },
  checkInWindow: "12:00 PM",
  checkOutTime: "11:00 AM",
  whatsapp: "919489392414",
  phone: "+91 94893 92414",
  altPhone: "+91 94423 69384",
  email: "ootyroyalmistretreat@gmail.com",
  address: "Bengal 7 Acra, Near Begal Tea Factory, Coonoor, The Nilgiris, Tamil Nadu",
  mapEmbed:
    "https://www.openstreetmap.org/export/embed.html?bbox=76.7415%2C11.3223%2C76.7815%2C11.3623&layer=mapnik&marker=11.342329%2C76.761467",
} as const;

export const PRICING = {
  roomNight: 3500, // one bedroom, per night
  roomMaxGuests: 3, // 2 adults + 1 child
  extraMattressFee: 500, // per night, extra bed for the child / 3rd guest in a room
  villaNight: 25000, // entire 5-bedroom villa, per night, breakfast included
  villaIncludedGuests: 10, // 2 per bedroom
  villaMaxGuests: 15,
  extraGuestFee: 700, // villa mode, per night per guest beyond villaIncludedGuests
  breakfastPerPerson: 250, // room mode only — paid at the property
  advancePercent: 25, // pay-now option: 25% of the total (rounded), balance at check-in
} as const;

// ── Hero images ──
// Exterior.jpeg is the default; hovering the hero swaps to Night Lite Facade.jpeg.
export const HERO_IMAGE = "/images/exterior.jpeg";
export const HERO_IMAGE_HOVER = "/images/night-lite-facade.jpeg";

export type BookingMode = "room" | "villa";

export type Photo = {
  url: string;
  caption: string;
  category: "Exterior" | "Living" | "Bedrooms" | "Bathrooms" | "Dining" | "Views & Outdoor";
};

// ── Real property photos — all 22 originals received & integrated ──
// Order matters: index 0 leads the Cottage page mosaic and the home gallery strip.
export const PHOTOS: Photo[] = [
  {
    url: "/images/exterior.jpeg",
    caption: "The retreat facade on a Coonoor evening",
    category: "Exterior",
  },
  {
    url: "/images/night-lite-facade.jpeg",
    caption: "After dark — every window glowing",
    category: "Exterior",
  },
  {
    url: "/images/gf-living-1.jpeg",
    caption: "Ground-floor living, dining & hall",
    category: "Living",
  },
  {
    url: "/images/gf-bedroom-1.jpeg",
    caption: "Ground-floor Bedroom 1 · bright & homey",
    category: "Bedrooms",
  },
  {
    url: "/images/bedroom-1.jpeg",
    caption: "Bedroom 1 · mountain-view double at dusk",
    category: "Bedrooms",
  },
  {
    url: "/images/terrace-view-deck.jpeg",
    caption: "Rooftop deck · 360° view of hills & tea gardens",
    category: "Views & Outdoor",
  },
  {
    url: "/images/bonfire.jpeg",
    caption: "Bonfire corner · chairs around the flames",
    category: "Views & Outdoor",
  },
  {
    url: "/images/gf-bedroom-2.jpeg",
    caption: "Ground-floor Bedroom 2 · double bed & wardrobe nook",
    category: "Bedrooms",
  },
  {
    url: "/images/gf-living-2.jpeg",
    caption: "The hall — sofas, staircase & dining table set",
    category: "Living",
  },
  {
    url: "/images/gf-living-3.jpeg",
    caption: "TV lounge & the staircase to the first floor",
    category: "Living",
  },
  {
    url: "/images/exterior-2.jpeg",
    caption: "Evening light over the home & the tea bushes",
    category: "Exterior",
  },
  {
    url: "/images/sit-out-portico.jpeg",
    caption: "The sit-out portico, lit up for the evening",
    category: "Exterior",
  },
  {
    url: "/images/gf-bedroom-1-2.jpeg",
    caption: "Ground-floor Bedroom 1 · double bed & TV wall",
    category: "Bedrooms",
  },
  {
    url: "/images/gf-bedroom-2-bathroom.jpeg",
    caption: "Ground-floor Bedroom 2 · attached bathroom & toilet",
    category: "Bathrooms",
  },
  {
    url: "/images/bedroom-1-balcony.jpeg",
    caption: "Bedroom 1 balcony chairs · last light on the hills",
    category: "Views & Outdoor",
  },
  {
    url: "/images/bedroom-2.jpeg",
    caption: "Bedroom 2 · bright, cosy & warm-lit",
    category: "Bedrooms",
  },
  {
    url: "/images/bedroom-3.jpeg",
    caption: "Bedroom 3 · marble wardrobes & warm lamps",
    category: "Bedrooms",
  },
  {
    url: "/images/bedroom-3-balcony.jpeg",
    caption: "Bedroom 3 · the balcony view at night",
    category: "Bedrooms",
  },
  {
    url: "/images/bedroom-3-alt.jpeg",
    caption: "Bedroom 3 · second angle with overhead cabinets",
    category: "Bedrooms",
  },
  {
    url: "/images/bedroom-3-sitting.jpeg",
    caption: "In-room sitting corner for slow evenings",
    category: "Living",
  },
  {
    url: "/images/bathroom-1.jpeg",
    caption: "Attached bathroom · 24×7 hot water",
    category: "Bathrooms",
  },
  {
    url: "/images/passage.jpeg",
    caption: "First-floor passage, softly lit",
    category: "Living",
  },
];

export type Review = {
  name: string;
  city: string;
  date: string;
  rating: number;
  text: string;
  avatarHue: number;
};

export const REVIEWS: Review[] = [
  {
    name: "Priya Sharma",
    city: "Delhi",
    date: "October 2026",
    rating: 5,
    text: "We booked for a 3-day weekend and didn't want to leave. Watching mist roll over the hills from the balcony with a cup of their Nilgiris chai is something I'll remember for years. The home-style breakfasts felt just like home. Booking on the site was smoother than any platform — instant confirmation.",
    avatarHue: 20,
  },
  {
    name: "Rohan Mehta",
    city: "Mumbai",
    date: "September 2026",
    rating: 5,
    text: "Travelled with 5 friends for a workation cum mini-reunion. WiFi held up for all our calls, the bonfire evenings were legendary, and Murugan's guided tea-trail walk at 7 AM is a must. The retreat is even better than the photos.",
    avatarHue: 100,
  },
  {
    name: "Ananya & Karthik Iyer",
    city: "Bengaluru",
    date: "September 2026",
    rating: 5,
    text: "Perfect anniversary stay. A setup of fresh Nilgiris flowers and a cake was waiting in our room on arrival — thoughtful touches everywhere. The garden, the bonfire, the mist — pure nature as promised. Direct booking got us the best rate too.",
    avatarHue: 350,
  },
  {
    name: "Karan Malhotra",
    city: "Chandigarh",
    date: "August 2026",
    rating: 4,
    text: "Gorgeous property with killer mountain views. The estate lane is narrow — take a sedan, or call ahead and Reception arranges a pickup from Coonoor station. Attached bathrooms were spotless, hot water round the clock. Kids loved the garden.",
    avatarHue: 55,
  },
  {
    name: "Sneha Kulkarni",
    city: "Pune",
    date: "July 2026",
    rating: 5,
    text: "Monsoon staycation done right. Rain on the windows, hot chocolate, board games and that bonfire corner. The caretaker Murugan took such good care of us — even pointed us to the toy-train viaduct photo spot.",
    avatarHue: 200,
  },
  {
    name: "Arjun Nair",
    city: "Hyderabad",
    date: "June 2026",
    rating: 5,
    text: "Booked direct for a week-long writing retreat. Quiet, warm, and the balcony table above the tea garden became my office. Couldn't recommend more for anyone needing to disconnect — nature genuinely feels like home here.",
    avatarHue: 260,
  },
];

export type Amenity = { icon: string; label: string; note?: string };

export const AMENITIES: Amenity[] = [
  { icon: "Mountain", label: "Mountain & tea-garden views", note: "Every bedroom faces the valley" },
  { icon: "Wifi", label: "Free high-speed Wi-Fi · 40 Mbps", note: "Workation friendly" },
  { icon: "Tv", label: "Wall-mounted TV in every bedroom", note: "With room heaters & premium linen" },
  { icon: "ChefHat", label: "Home-style cook on request", note: "Nilgiris & South Indian menus" },
  { icon: "Car", label: "Free on-site parking", note: "2 cars under the porch" },
  { icon: "UtensilsCrossed", label: "Fully equipped kitchen", note: "Filter coffee & tea box on us" },
  { icon: "BedDouble", label: "5 comfortable bedrooms · 7 beds", note: "Premium linen & room heaters" },
  { icon: "ShowerHead", label: "5 attached bathrooms · 24×7 hot water", note: "Every bedroom has its own bathroom & toilet" },
  { icon: "FlameKindling", label: "Bonfire corner in the garden", note: "Complimentary once per stay" },
  { icon: "Telescope", label: "Rooftop terrace · 360° view deck", note: "Sunrise, sunset & valley views" },
  { icon: "Trees", label: "Private tea-garden walking trail", note: "Guided estate walk at 7 AM" },
  { icon: "Dog", label: "Pet friendly", note: "Fur babies welcome free" },
  { icon: "WashingMachine", label: "Housekeeping & laundry", note: "Daily light housekeeping" },
  { icon: "Music", label: "Board games & books", note: "Bluetooth speaker on request" },
  { icon: "Sparkles", label: "Caretaker on site", note: "Murugan — Tamil, Hindi & English" },
];

export const HIGHLIGHTS = [
  {
    icon: "CliffsideDeck",
    title: "Balcony above the mist",
    text: "First-floor balconies hover over the tea garden — sunrise chai, evening mist that fills the valley like a bowl of milk, and blankets on tap.",
  },
  {
    icon: "Hearth",
    title: "Bonfire evenings",
    text: "As the hills go dark, the bonfire is lit and the chairs come out in a circle — warmth, stories and starlit skies, the homely way to end a mountain day.",
  },
  {
    icon: "Chef",
    title: "Homely Nilgiris kitchen",
    text: "Our kitchen serves home-style comfort — puttu and kadala, vegetable stew, homemade granola — from a menu you build at check-in.",
  },
  {
    icon: "Trail",
    title: "Tea trails & the toy train",
    text: "A private path winds into the tea estate behind the house, and the Nilgiri Mountain Railway's blue engine crosses the viaduct right below.",
  },
] as const;

export const FAQS = [
  {
    q: "How do I reach Ooty Royal Mist Retreat?",
    a: "We're about 2.5–3 hrs (70 km) from Coimbatore International Airport, 10 minutes from Coonoor railway station, and 20 minutes from Ooty town via NH181. The Nilgiri Mountain Railway toy train from Mettupalayam to Coonoor takes ~3.5 hrs — book NMR seats a few weeks ahead, it's an experience in itself. Send us your ETA on WhatsApp and we'll meet you at the gate; station pickup is free, airport pickup can be arranged for ₹3,000.",
  },
  {
    q: "Is food included in the tariff?",
    a: "Entire-villa bookings include a complimentary home-style Nilgiris breakfast for everyone. Bedroom guests can add breakfast for ₹250 per person per day, payable at the property. Lunch and dinner can be ordered from our in-house kitchen menu — pay per meal directly to the cook. A garden BBQ or bonfire dinner can be pre-booked for ₹800 per person, and our homemade chocolate is always on the house.",
  },
  {
    q: "What is the cancellation policy?",
    a: "Free cancellation up to 24 hours before check-in — full refund, no questions asked. Cancellations within 24 hours of check-in and no-shows are non-refundable.",
  },
  {
    q: "Is the villa suitable for children and pets?",
    a: "Very much so. We keep a cot, high chair and board games, and the lawn is fully fenced. Pets stay free — we just ask they stay off the beds. The terraced garden has a few steps, so toddlers need supervision outdoors.",
  },
  {
    q: "Do you have good Wi-Fi for remote work?",
    a: "Yes — free fibre-backed 40 Mbps Wi-Fi with a power backup that keeps the router and lights running through outages. The dining nook makes a bright work spot, and the mist-view bedroom has its own desk.",
  },
  {
    q: "What's the weather like, and do mobile networks work?",
    a: "Coonoor sits at ~1,850 m, so nights are cool year-round (10–18°C) — carry a light jacket even in summer. Jio and Airtel work reliably at the property; BSNL is patchy. And yes, the mist is a real feature: most evenings the valley fills up around 5 PM. That's the 'Royal Mist' in our name.",
  },
] as const;

// ─── Date helpers (all dates are local "YYYY-MM-DD" strings) ───

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromISODate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: string, n: number): string {
  const d = fromISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function nightsBetween(a: string, b: string): number {
  const ms = fromISODate(b).getTime() - fromISODate(a).getTime();
  return Math.round(ms / 86400000);
}

export function eachNight(checkIn: string, checkOut: string): string[] {
  const out: string[] = [];
  let cur = checkIn;
  while (cur < checkOut) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}

export function formatINR(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}

export function formatDateShort(iso: string): string {
  return fromISODate(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ─── Pricing engine (shared client + server; server re-runs this) ───

export const ROOMS_TOTAL = 5;

export type Quote = {
  mode: BookingMode;
  nights: number;
  nightRate: number;
  baseAmount: number;
  extraGuests: number;
  extraGuestFee: number;
  cleaningFee: number;
  serviceFee: number;
  totalAmount: number;
  advanceAmount: number; // 25% of total, rounded to the nearest rupee — pay-now option
  dueAtStay: number; // balance payable at check-in
};

export function minNightsFor(mode: BookingMode): number {
  return mode === "room" ? COTTAGE.minNightsRoom : COTTAGE.minNights;
}

export function maxGuestsFor(mode: BookingMode): number {
  return mode === "room" ? PRICING.roomMaxGuests : PRICING.villaMaxGuests;
}

export function quoteStay(
  checkIn: string,
  checkOut: string,
  guests: number,
  mode: BookingMode = "villa"
): Quote | null {
  const nights = nightsBetween(checkIn, checkOut);
  if (
    nights < minNightsFor(mode) ||
    nights > COTTAGE.maxNights ||
    guests < 1 ||
    guests > maxGuestsFor(mode)
  )
    return null;

  const nightRate = mode === "room" ? PRICING.roomNight : PRICING.villaNight;
  const baseAmount = nightRate * nights;
  const included = mode === "room" ? 2 : PRICING.villaIncludedGuests;
  const extraFeePerGuest = mode === "room" ? PRICING.extraMattressFee : PRICING.extraGuestFee;
  const extraGuests = Math.max(0, guests - included);
  const extraGuestFee = extraGuests * extraFeePerGuest * nights;
  const totalAmount = baseAmount + extraGuestFee;
  const advanceAmount = Math.round(totalAmount * (PRICING.advancePercent / 100));

  return {
    mode,
    nights,
    nightRate,
    baseAmount,
    extraGuests,
    extraGuestFee,
    cleaningFee: 0,
    serviceFee: 0,
    totalAmount,
    advanceAmount,
    dueAtStay: totalAmount - advanceAmount,
  };
}

// Guest-facing WhatsApp deep link
export function whatsappLink(message: string): string {
  return `https://wa.me/${COTTAGE.whatsapp}?text=${encodeURIComponent(message)}`;
}
