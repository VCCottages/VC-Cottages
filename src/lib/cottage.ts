// ─── Ooty Royal Mist Retreat — property profile, pricing engine & shared helpers ───

export const COTTAGE = {
  name: "Ooty Royal Mist Retreat",
  tagline: "A Homely Stay · Peaceful Vibes · Relaxed Moments",
  location: "Bengal 7 Acra, Near Begal Tea Factory, Coonoor",
  region: "Coonoor, The Nilgiris",
  description:
    "Set on a quiet tea-estate lane at 1,850 m above sea level, Ooty Royal Mist Retreat is a two-storey stone villa wrapped in flower gardens on Bengal 7 Acre, just past the Begal Tea Factory in Coonoor. Four comfortable bedrooms open onto mountain and tea-garden views, mist rolls over the balcony almost every evening, and the lounge's wood-burning fireplace keeps chilly Nilgiris nights warm. A homely stay with peaceful vibes and relaxed moments — where nature feels like home.",
  propertyType: "Entire stone villa",
  bedrooms: 4,
  beds: 6,
  baths: 4,
  maxGuests: 8,
  includedGuests: 6,
  minNights: 2,
  maxNights: 14,
  rating: 4.88,
  reviewCount: 96,
  bookedTimesThisMonth: 9,
  responseTime: "within an hour",
  host: {
    name: "Vikram & Chitra",
    initials: "VC",
    joined: "Hosting since 2021",
    bio: "Nilgiris-born Vikram and Chitra restored Vikram's family stone house on Bengal 7 Acre into a four-bedroom retreat, keeping the original granite walls, both fireplaces and the flower garden his grandmother planted. They live 15 minutes away and love sending guests to the right tea stall, the exact toy-train timings and mist-view points only locals know.",
  },
  checkInWindow: "1:00 PM – 7:00 PM",
  checkOutTime: "10:30 AM",
  whatsapp: "919489392414",
  phone: "+91 94893 92414",
  altPhone: "+91 94423 69384",
  email: "ootyroyalmistretreat@gmail.com",
  address: "Bengal 7 Acra, Near Begal Tea Factory, Coonoor, The Nilgiris, Tamil Nadu",
  mapEmbed:
    "https://www.openstreetmap.org/export/embed.html?bbox=76.77%2C11.33%2C76.82%2C11.37&layer=mapnik&marker=11.3517%2C76.7955",
} as const;

export const PRICING = {
  baseNight: 7500,
  weekendNight: 8900, // Fri & Sat nights
  cleaningFee: 1000,
  serviceFeePct: 0.08,
  extraGuestFee: 700, // per night per guest beyond includedGuests
  petFee: 0,
} as const;

export type Photo = {
  url: string;
  caption: string;
  category: "Exterior" | "Living" | "Bedrooms" | "Dining" | "Views & Outdoor";
};

export const PHOTOS: Photo[] = [
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/3a80774707cd.jpeg",
    caption: "The villa above the tea slopes",
    category: "Exterior",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/e6feab310259.jpg",
    caption: "Mist-view king room with stone wall",
    category: "Bedrooms",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/c806d94ddffb.jpg",
    caption: "The fireplace lounge",
    category: "Living",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d02cb99cb7ae.jpg",
    caption: "Morning mist from the balcony",
    category: "Views & Outdoor",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/2a114105badd.jpeg",
    caption: "Great room around the stone hearth",
    category: "Living",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/afc14fb76dd4.jpg",
    caption: "Flower-lined walkway across the lawn",
    category: "Exterior",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/3b3de018c4a0.jpg",
    caption: "The Nilgiri Mountain Railway curls past the estate",
    category: "Views & Outdoor",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/3dd605f77114.jpg",
    caption: "Sun-washed pine bedroom",
    category: "Bedrooms",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/5681d82fc8bd.jpg",
    caption: "Bright café-style dining nook",
    category: "Dining",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d7849655a427.jpeg",
    caption: "Tea-slope walking trail behind the property",
    category: "Views & Outdoor",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/744910676b2d.jpg",
    caption: "Fire-pit evenings on the terrace",
    category: "Views & Outdoor",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/e75d44f1aec4.jpg",
    caption: "The book-lover's room",
    category: "Bedrooms",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/cc3b899a927b.jpg",
    caption: "Royal Mist across the valley",
    category: "Exterior",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/84b63c325c5e.jpg",
    caption: "Garden high tea on the lawn",
    category: "Dining",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/393e40c8f23e.jpg",
    caption: "Veranda rockers for slow evenings",
    category: "Views & Outdoor",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/e5d4b9a27a46.jpg",
    caption: "Terraced flower gardens of Bengal 7 Acre",
    category: "Views & Outdoor",
  },
];

export const HERO_IMAGE = PHOTOS[0].url;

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
    text: "We booked for a 3-day weekend and didn't want to leave. Watching mist roll over the tea estate from the balcony with a cup of their Nilgiris chai is something I'll remember for years. Chitra's breakfasts felt like home. Booking on the site was smoother than any platform — instant confirmation.",
    avatarHue: 20,
  },
  {
    name: "Rohan Mehta",
    city: "Mumbai",
    date: "September 2026",
    rating: 5,
    text: "Travelled with 5 friends for a workation cum mini-reunion. WiFi held up for all our calls, the fireplace evenings were legendary, and Murugan's guided tea-trail walk at 7 AM is a must. The stone villa is even better than the photos.",
    avatarHue: 100,
  },
  {
    name: "Ananya & Vikram Iyer",
    city: "Bengaluru",
    date: "September 2026",
    rating: 5,
    text: "Perfect anniversary stay. The hosts had fresh Nilgiris flowers and a cake ready on arrival — thoughtful touches everywhere. The garden, the potted geraniums, the mist — pure nature as promised. Direct booking got us the host discount too.",
    avatarHue: 350,
  },
  {
    name: "Karan Malhotra",
    city: "Chandigarh",
    date: "August 2026",
    rating: 4,
    text: "Gorgeous property with killer mountain views. The estate lane is narrow — take a sedan, or call ahead and Vikram arranges a pickup from Coonoor station. Fireplace, bonfire, great homely food. Kids loved the garden.",
    avatarHue: 55,
  },
  {
    name: "Sneha Kulkarni",
    city: "Pune",
    date: "July 2026",
    rating: 5,
    text: "Monsoon staycation done right. Rain on the stone walls, hot chocolate, board games and that fireplace lounge. The caretaker Murugan took such good care of us — even pointed us to the toy-train viaduct photo spot.",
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
  { icon: "Flame", label: "Wood-burning fireplace lounge", note: "Firewood included on chilly nights" },
  { icon: "ChefHat", label: "Home-style cook on request", note: "Nilgiris & South Indian menus" },
  { icon: "Car", label: "Free on-site parking", note: "2 cars under the porch" },
  { icon: "UtensilsCrossed", label: "Fully equipped kitchen", note: "Filter coffee & tea box on us" },
  { icon: "BedDouble", label: "4 comfortable bedrooms · 6 beds", note: "Premium linen & room heaters" },
  { icon: "ShowerHead", label: "4 baths · 24×7 hot water", note: "Solar + geyser backup" },
  { icon: "FlameKindling", label: "Bonfire corner in the garden", note: "Complimentary once per stay" },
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
    title: "Fireplace evenings",
    text: "A wood-burning fireplace anchors the lounge. First fire is lit before you arrive on chilly nights — board games and filter coffee included.",
  },
  {
    icon: "Chef",
    title: "Homely Nilgiris kitchen",
    text: "Chitra's kitchen serves home-style comfort — puttu and kadala, vegetable stew, homemade granola — from a menu you build at check-in.",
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
    a: "Stay includes a home-style Nilgiris breakfast. Lunch and dinner can be ordered from our in-house kitchen menu — pay per meal directly to the cook. A garden BBQ or bonfire dinner can be pre-booked for ₹800 per person, and Chitra's homemade chocolate is always on the house.",
  },
  {
    q: "What is the cancellation policy?",
    a: "Free cancellation up to 7 days before check-in for a full refund. Within 7 days, 50% of the stay is refundable as a credit note valid for 12 months. No-shows are non-refundable.",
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

export function isWeekendNight(iso: string): boolean {
  const day = fromISODate(iso).getDay();
  return day === 5 || day === 6; // Friday & Saturday nights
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

export type Quote = {
  nights: number;
  weekendNights: number;
  baseAmount: number;
  extraGuestFee: number;
  cleaningFee: number;
  serviceFee: number;
  totalAmount: number;
  perNightRates: { date: string; rate: number; weekend: boolean }[];
};

export function quoteStay(
  checkIn: string,
  checkOut: string,
  guests: number
): Quote | null {
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < COTTAGE.minNights || nights > COTTAGE.maxNights) return null;
  const extraGuests = Math.max(0, guests - COTTAGE.includedGuests);

  const perNightRates = eachNight(checkIn, checkOut).map((date) => ({
    date,
    rate: isWeekendNight(date) ? PRICING.weekendNight : PRICING.baseNight,
    weekend: isWeekendNight(date),
  }));

  const baseAmount = perNightRates.reduce((s, r) => s + r.rate, 0);
  const extraGuestFee = extraGuests * PRICING.extraGuestFee * nights;
  const cleaningFee = PRICING.cleaningFee;
  const serviceFee = Math.round((baseAmount + extraGuestFee) * PRICING.serviceFeePct);
  const totalAmount = baseAmount + extraGuestFee + cleaningFee + serviceFee;

  return {
    nights,
    weekendNights: perNightRates.filter((r) => r.weekend).length,
    baseAmount,
    extraGuestFee,
    cleaningFee,
    serviceFee,
    totalAmount,
    perNightRates,
  };
}

// Guest-facing WhatsApp deep link
export function whatsappLink(message: string): string {
  return `https://wa.me/${COTTAGE.whatsapp}?text=${encodeURIComponent(message)}`;
}
