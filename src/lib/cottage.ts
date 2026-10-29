// ─── Cedarwood Haven — cottage profile, pricing engine & shared helpers ───

export const COTTAGE = {
  name: "Cedarwood Haven",
  tagline: "A cliffside cedar retreat above the mist line",
  location: "Naggar Road, Old Manali, Himachal Pradesh",
  region: "Manali, Himachal Pradesh",
  description:
    "Perched on a deodar-draped ridge 2,100 m above sea level, Cedarwood Haven is a hand-built cedarwood cottage with floor-to-ceiling valley views, a stone hearth that never goes cold, and a cliff-edge deck where mornings begin with mist rolling over the Dhauladhar range. Three quiet bedrooms, a chef's kitchen on request, and a bonfire lawn make it the perfect 3-day weekend escape for families and small crews.",
  propertyType: "Entire cottage",
  bedrooms: 3,
  beds: 5,
  baths: 3,
  maxGuests: 6,
  includedGuests: 4,
  minNights: 2,
  maxNights: 14,
  rating: 4.92,
  reviewCount: 128,
  bookedTimesThisMonth: 11,
  responseTime: "within an hour",
  host: {
    name: "Aarav & Meera Thakur",
    initials: "AT",
    joined: "Hosting since 2019",
    bio: "Manali-born Aarav and Meera left Delhi corporate jobs to build Cedarwood Haven with local craftsmen, reclaimed deodar and a lot of love. They live 10 minutes away and love pointing guests to secret trails, yak cheese bakeries and the best trout on the river.",
  },
  checkInWindow: "2:00 PM – 8:00 PM",
  checkOutTime: "11:00 AM",
  whatsapp: "919876543210",
  phone: "+91 98765 43210",
  email: "stay@cedarwoodhaven.in",
  address: "Cedarwood Haven, Naggar Road, Old Manali, HP 175131",
  mapEmbed:
    "https://www.openstreetmap.org/export/embed.html?bbox=77.16%2C32.22%2C77.22%2C32.27&layer=mapnik&marker=32.2432%2C77.1892",
} as const;

export const PRICING = {
  baseNight: 8500,
  weekendNight: 9800, // Fri & Sat nights
  cleaningFee: 1200,
  serviceFeePct: 0.08,
  extraGuestFee: 800, // per night per guest beyond includedGuests
  petFee: 0,
} as const;

export type Photo = {
  url: string;
  caption: string;
  category: "Exterior" | "Living" | "Bedrooms" | "Dining" | "Views & Outdoor";
};

export const PHOTOS: Photo[] = [
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/bdc99323b5d4.png",
    caption: "Cliff-edge deck & fire pit above the mist line",
    category: "Views & Outdoor",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/ae40843fbcd6.png",
    caption: "The cottage across the mountain stream",
    category: "Exterior",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d3bc3406d4dd.jpg",
    caption: "Great room with the stone hearth",
    category: "Living",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/d7011e2a3cf8.jpg",
    caption: "Timber lounge & fireplace corner",
    category: "Living",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/a66c28809048.jpg",
    caption: "Attic suite with valley-view windows",
    category: "Bedrooms",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/e38eabccbbba.jpg",
    caption: "Cedar master with private fireplace",
    category: "Bedrooms",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/484ff4b764b4.jpg",
    caption: "Serene king room under the eaves",
    category: "Bedrooms",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/44d6ad7ea251.jpg",
    caption: "Sunlit dining nook",
    category: "Dining",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/df4391d7e87e.jpeg",
    caption: "Deck breakfast over the valley",
    category: "Views & Outdoor",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/968d07fd2ae1.jpg",
    caption: "Covered porch with fire table & rockers",
    category: "Views & Outdoor",
  },
  {
    url: "https://z-cdn.chatglm.cn/image-search-mcp/images-ppt/939b17299c39.jpeg",
    caption: "Bonfire lawn — marshmallows on us",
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
    text: "We booked for a 3-day weekend and didn't want to leave. The attic room at sunrise with mist below the deck is something I'll remember for years. Meera's parathas by the hearth were the cherry on top. Booking on the site was smoother than Airbnb — instant confirmation.",
    avatarHue: 20,
  },
  {
    name: "Rohan Mehta",
    city: "Mumbai",
    date: "September 2026",
    rating: 5,
    text: "Travelled with 5 friends for a workation cum mini-reunion. WiFi held up for calls, bonfire evenings were legendary, and Aarav's trout barbecue by the stream is a must. The cottage is even better than the photos.",
    avatarHue: 100,
  },
  {
    name: "Ananya & Vikram Iyer",
    city: "Bengaluru",
    date: "September 2026",
    rating: 5,
    text: "Perfect anniversary stay. The hosts had marigolds and a cake ready on arrival — thoughtful touches everywhere. The cedar interiors smell incredible. Direct booking got us the host discount too.",
    avatarHue: 350,
  },
  {
    name: "Karan Malhotra",
    city: "Chandigarh",
    date: "August 2026",
    rating: 4,
    text: "Gorgeous property with killer views. Road up is narrow — take a sedan not an SUV, or just call Aarav and he arranges a pickup. Fireplace, bonfire, great food. Kids loved the lawn.",
    avatarHue: 55,
  },
  {
    name: "Sneha Kulkarni",
    city: "Pune",
    date: "July 2026",
    rating: 5,
    text: "Monsoon staycation done right. Rain on the cedar roof, hot chocolate, board games and that stone fireplace. The caretaker Dhompa bhaiya took such good care of us.",
    avatarHue: 200,
  },
  {
    name: "Arjun Nair",
    city: "Hyderabad",
    date: "June 2026",
    rating: 5,
    text: "Booked direct for a week-long writing retreat. Quiet, warm, and the deck table over the valley became my office. Couldn't recommend more for anyone needing to disconnect.",
    avatarHue: 260,
  },
];

export type Amenity = { icon: string; label: string; note?: string };

export const AMENITIES: Amenity[] = [
  { icon: "Mountain", label: "Valley & Dhauladhar views", note: "Every bedroom faces the valley" },
  { icon: "Flame", label: "Wood-burning stone fireplace", note: "Firewood included" },
  { icon: "Wifi", label: "55 Mbps Starlink WiFi", note: "Workation friendly" },
  { icon: "ChefHat", label: "In-house cook", note: "On request · HP cuisine & tandoor" },
  { icon: "Car", label: "Free private parking", note: "2 cars + EV socket" },
  { icon: "UtensilsCrossed", label: "Full chef's kitchen", note: "Induction, oven, filter coffee" },
  { icon: "BedDouble", label: "3 bedrooms · 5 beds", note: "Premium linens & heaters" },
  { icon: "ShowerHead", label: "3 baths · 24×7 hot water", note: "Geyser + solar" },
  { icon: "Firepit", label: "Bonfire lawn", note: "Complimentary once per stay" },
  { icon: "Trees", label: "Private deodar forest trail", note: "Guided morning walk" },
  { icon: "Dog", label: "Pet friendly", note: "Fur babies welcome free" },
  { icon: "WashingMachine", label: "Laundry & housekeeping", note: "Daily light housekeeping" },
  { icon: "Music", label: "Bluetooth speaker & board games", note: "Vinyl on weekends" },
  { icon: "Sparkles", label: "Caretaker on site", note: "Dhompa, speaks Hindi & English" },
];

export const HIGHLIGHTS = [
  {
    icon: "CliffsideDeck",
    title: "Cliff-edge fire deck",
    text: "A glass-railed deck hovering over the valley — sunrise chai, stargazing and an iron fire pit with blankets on tap.",
  },
  {
    icon: "Hearth",
    title: "The hearth never sleeps",
    text: "A dry-stone fireplace in the great room burns reclaimed deodar. First fire is lit before you arrive, every time.",
  },
  {
    icon: "Chef",
    title: "Himachali kitchen on call",
    text: "Siddu, trout almondine, rajma chawal — our cook serves mountain comfort food from a menu you build at check-in.",
  },
  {
    icon: "Trail",
    title: "Trailhead at the gate",
    text: "A private deodar trail loops to Lamadug meadows. Guides, packed lunches and trekking poles on request.",
  },
] as const;

export const FAQS = [
  {
    q: "How do I reach Cedarwood Haven?",
    a: "We're 25 minutes from Bhuntar airport (KUU) and 30 minutes from Manali Mall Road. Drive up Naggar Road to Goshal village — the last 400 m is a paved single lane. Send us your ETA on WhatsApp and Dhompa will meet you at the gate. Pickup from Manali can be arranged for ₹1,200 round trip.",
  },
  {
    q: "Is food included in the tariff?",
    a: "Stay includes breakfast (Himachali set menu). Lunch and dinner can be ordered from our in-house kitchen menu — pay per meal to the cook directly. A BBQ/trout dinner on the deck can be pre-booked for ₹900 per person.",
  },
  {
    q: "What is the cancellation policy?",
    a: "Free cancellation up to 7 days before check-in for a full refund. Within 7 days, 50% of the stay is refundable as a credit note valid for 12 months. No-shows are non-refundable.",
  },
  {
    q: "Is the cottage suitable for children and pets?",
    a: "Very much so. We keep a cot, high chair and board games, and the lawn is fully fenced. Pets stay free — we just ask they stay off the beds. Do note the deck has a drop, so toddlers need supervision.",
  },
  {
    q: "Do you have good WiFi for remote work?",
    a: "Yes — Starlink-backed 55 Mbps with a UPS power backup that runs the router, heaters and kitchen through outages. Two work desks and a dedicated video-call corner in the loft.",
  },
  {
    q: "What about mobile networks?",
    a: "Jio and Airtel work reliably at the property; BSNL is patchy. In heavy snow both can fluctuate, but the Starlink connection is unaffected.",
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
