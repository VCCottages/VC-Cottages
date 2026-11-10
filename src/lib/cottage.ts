// ─── VC Cottages — property profile, pricing engine & shared helpers ───

export const COTTAGE = {
  name: "VC Cottages",
  tagline: "A Homely Stay · Peaceful Vibes · Relaxed Moments",
  location: "Bengal 7 Acre, near Bengal Tea Factory, Coonoor",
  region: "Coonoor, The Nilgiris",
  description:
    "Set on a quiet lane at 1,850 m above sea level on Bengal 7 Acre, just past the Bengal Tea Factory in Coonoor, VC Cottages is a homely hill retreat wrapped in greenery. All five comfortable bedrooms come with their own attached bathroom and toilet, and open onto mountain, valley and tea-plantation views — mist rolls over the balcony almost every evening, and the bonfire corner keeps chilly Nilgiris nights warm. Book a bedroom from ₹3,500 a night or the whole 5-bedroom villa for ₹25,000 a night — complimentary home-style breakfast with every booking, and a free separate driver room when you take the villa. A homely stay with peaceful vibes and relaxed moments, where nature feels like home.",
  propertyType: "5-bedroom retreat · all attached baths",
  bedrooms: 5,
  beds: 7,
  baths: 5,
  maxGuests: 20,
  includedGuests: 20,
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
    bio: "Our front-desk Reception team looks after everything at VC Cottages — check-in and check-out, breakfast menus, bonfire evenings, pickups from Coonoor station and honest local tips on tea stalls, toy-train timings and mist-view points only locals know. Message us on WhatsApp any time; a real person answers, usually within the hour.",
  },
  checkInWindow: "12:00 PM",
  checkOutTime: "11:00 AM",
  whatsapp: "919489392414",
  phone: "+91 94893 92414",
  altPhone: "+91 94423 69384",
  email: "vccottageooty@gmail.com",
  address: "Bengal 7 Acre, near Bengal Tea Factory, Coonoor, The Nilgiris, Tamil Nadu",
  mapEmbed:
    "https://www.openstreetmap.org/export/embed.html?bbox=76.7415%2C11.3223%2C76.7815%2C11.3623&layer=mapnik&marker=11.342329%2C76.761467",
  gstin: "33AIBPC7538G1ZL",
  googleReviewUrl:
    process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ||
    "https://www.google.com/maps/search/?api=1&query=VC+Cottages+Bengal+7+Acre+Coonoor",
} as const;

// ── UPI payments — guest pays the cottage UPI ID, Reception verifies manually ──
export const UPI = {
  id: "vccottage@kbl",
  payeeName: "VC Cottages",
} as const;

/** UPI deep link — opens GPay / PhonePe / Paytm / any UPI app with amount pre-filled. */
export function upiLink(amountInr: number, note: string): string {
  const cleanNote = encodeURIComponent(note.slice(0, 48));
  const payee = encodeURIComponent(UPI.payeeName);
  return `upi://pay?pa=${UPI.id}&pn=${payee}&am=${amountInr.toFixed(2)}&cu=INR&tn=${cleanNote}`;
}

export const PRICING = {
  roomNightFrom: 3500, // cheapest bedroom rate card (ground floor) — see ROOM_TYPES
  roomMaxGuests: 3, // 2 adults + 1 child
  extraMattressFee: 500, // per night, extra bed for the child / 3rd guest in a room
  villaNight: 25000, // entire 5-bedroom villa, per night — breakfast, bonfire, extra beds & driver room included
  villaIncludedGuests: 20, // up to 20 members, extra beds on the house
  villaMaxGuests: 20,
  extraGuestFee: 700, // kept for oversized groups arranged on request — never charged up to 20 members
  advancePercent: 25, // pay-now option: 25% of the total (rounded), balance at check-in
} as const;

// ── Bedroom rate cards — the guest picks a type on the booking page ──
// Individual rooms range from ₹3,500 to ₹4,500 per night.
export type RoomType = {
  id: string;
  label: string;
  detail: string;
  rate: number; // per night
  count: number; // bedrooms of this type in the villa
};

export const ROOM_TYPES: RoomType[] = [
  {
    id: "gf-bedroom",
    label: "Deluxe Double Room",
    detail: "Step-free ground floor bedroom — double bed, attached bathroom, garden & sit-out access",
    rate: 3500,
    count: 2,
  },
  {
    id: "ff-balcony",
    label: "Super Deluxe Balcony Room",
    detail: "First-floor bedroom with a private balcony, mist & valley views, attached bathroom",
    rate: 4000,
    count: 2,
  },
  {
    id: "ff-master-suite",
    label: "Royal Master Suite",
    detail: "Our largest luxury suite with private balcony, sitting lounge, wardrobes & attached bath",
    rate: 4500,
    count: 1,
  },
];

export function roomTypeById(id?: string | null): RoomType {
  return ROOM_TYPES.find((t) => t.id === id) ?? ROOM_TYPES[0];
}

// ── Floor-first room picker — the guest picks a floor, then a bedroom on it ──
// 5 bedrooms across 2 floors: ground floor 2 rooms, first floor 3 rooms.
// Every room maps to its rate card in ROOM_TYPES, so pricing, availability and
// the bookings API are unchanged — the floor picker is purely presentation.
export type FloorId = "ground" | "first";

export type Room = {
  id: string;
  floor: FloorId;
  label: string; // friendly room name shown on the cards
  bed?: string; // optional bedroom tag
  detail: string;
  rate: number; // per night — mirrors the mapped rate card
  photo: string;
  roomTypeId: string; // rate card in ROOM_TYPES that actually gets booked
};

export type Floor = {
  id: FloorId;
  label: string;
  tagline: string;
  rooms: Room[];
};

export const FLOORS: Floor[] = [
  {
    id: "ground",
    label: "Ground Floor",
    tagline: "Step-free, opens to the garden & sit-out",
    rooms: [
      {
        id: "gf-1",
        floor: "ground",
        label: "Deluxe Double",
        bed: "Garden Sit-out",
        detail: "Double bed & TV wall · attached bathroom · step-free garden access",
        rate: 3500,
        photo: "/images/gf-bedroom-1.jpeg",
        roomTypeId: "gf-bedroom",
      },
      {
        id: "gf-2",
        floor: "ground",
        label: "Deluxe Double",
        bed: "Tea Walk Access",
        detail: "Double bed & wardrobe nook · attached bathroom · step-free garden access",
        rate: 3500,
        photo: "/images/gf-bedroom-2.jpeg",
        roomTypeId: "gf-bedroom",
      },
    ],
  },
  {
    id: "first",
    label: "First Floor",
    tagline: "Private balconies over the tea slopes",
    rooms: [
      {
        id: "ff-1",
        floor: "first",
        label: "Super Deluxe Balcony",
        bed: "Mountain View",
        detail: "Mountain-view double with a private balcony · attached bathroom",
        rate: 4000,
        photo: "/images/bedroom-1.jpeg",
        roomTypeId: "ff-balcony",
      },
      {
        id: "ff-2",
        floor: "first",
        label: "Super Deluxe Balcony",
        bed: "Valley View",
        detail: "Bright & cosy with a private balcony over valley views · attached bathroom",
        rate: 4000,
        photo: "/images/bedroom-2.jpeg",
        roomTypeId: "ff-balcony",
      },
      {
        id: "ff-suite",
        floor: "first",
        label: "Royal Master Suite",
        bed: "Balcony Lounge",
        detail: "Our largest bedroom — sitting lounge, wardrobes, private balcony & attached bath",
        rate: 4500,
        photo: "/images/bedroom-3.jpeg",
        roomTypeId: "ff-master-suite",
      },
    ],
  },
];

export function floorById(id: FloorId): Floor {
  return FLOORS.find((f) => f.id === id) ?? FLOORS[0];
}

/** Which floor a rate card sits on — used to sync the floor picker with the draft. */
export function floorIdForRoomType(roomTypeId?: string | null): FloorId {
  return roomTypeById(roomTypeId).id === "gf-bedroom" ? "ground" : "first";
}

// ── Taxi & transfers — arranged by Reception, fares paid to the driver (cash/UPI) ──
// Rates marked "On request" until the owner shares fixed fares — never invent prices.
export type TaxiService = {
  id: string;
  label: string;
  detail: string;
  rate: string; // display text, e.g. "₹3,000 one way" or "On request"
};

export const TAXI_SERVICES: TaxiService[] = [
  {
    id: "station-transfer",
    label: "Station & bus-stand transfers",
    detail:
      "Pickup and drop across the Nilgiris — Coimbatore, Mettupalayam, Coonoor and Ooty railway stations & bus stands",
    rate: "On request",
  },
  {
    id: "airport-transfer",
    label: "Coimbatore Airport transfer",
    detail: "Coimbatore International Airport pickup or drop — one way, sedan or SUV",
    rate: "On request",
  },
  {
    id: "sightseeing",
    label: "Local sightseeing trips",
    detail: "Ooty town & lake, Doddabetta peak, tea factory & museum, toy-train photo points",
    rate: "On request",
  },
  {
    id: "full-day-taxi",
    label: "Full-day taxi at disposal",
    detail: "Car and driver for the day (approx. 8 hrs / 80 km) — plan your own route",
    rate: "On request",
  },
];

export const TAXI_NOTE =
  "Taxis are arranged by Reception and paid directly to the driver (cash or UPI) — nothing is charged online. Coonoor railway-station pickup stays free for staying guests. Reception confirms the exact fare on WhatsApp before each trip.";

// ── Hero images ──
// exterior.jpeg is the default; hovering the hero transitions to evening light (exterior-2.jpeg).
export const HERO_IMAGE = "/images/exterior.jpeg";
export const HERO_IMAGE_HOVER = "/images/exterior-2.jpeg";

// ── 360° virtual tour (Panoraven embed) ──
// Shown on The Cottage page right under the photo mosaic; loads only when the guest taps it.
export const PANORAMA_EMBED = "https://panoraven.com/en/embed/tByLjWWNj3";
export const PANORAMA_POSTER = "/images/terrace-view-deck.jpeg";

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
    url: "/images/guest-moments/villa-misty-facade.jpeg",
    caption: "Misty mountain atmosphere surrounding the serene retreat",
    category: "Exterior",
  },
  {
    url: "/images/gf-living-1.jpeg",
    caption: "Ground-floor living, dining & hall",
    category: "Living",
  },
  {
    url: "/images/gf-bedroom-1.jpeg",
    caption: "Tea View · ground-floor bedroom · bright & homey",
    category: "Bedrooms",
  },
  {
    url: "/images/bedroom-1.jpeg",
    caption: "Mist View · first-floor bedroom · mountain view at dusk",
    category: "Bedrooms",
  },
  {
    url: "/images/terrace-view-deck.jpeg",
    caption: "Rooftop deck · 360° hills & tea-plantation views",
    category: "Views & Outdoor",
  },
  {
    url: "/images/bonfire.jpeg",
    caption: "Bonfire corner · chairs around the flames",
    category: "Views & Outdoor",
  },
  {
    url: "/images/gf-bedroom-2.jpeg",
    caption: "Garden View · ground-floor bedroom · double bed & wardrobe nook",
    category: "Bedrooms",
  },
  {
    url: "/images/Hall 1.png",
    caption: "The grand living hall — sofas, lounge & dining area",
    category: "Living",
  },
  {
    url: "/images/Hall 2.png",
    caption: "Spacious TV lounge & staircase to the first floor",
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
    caption: "Tea View · ground-floor bedroom · double bed & TV wall",
    category: "Bedrooms",
  },
  {
    url: "/images/gf-bedroom-2-bathroom.jpeg",
    caption: "Garden View · ground-floor bedroom · attached bathroom & toilet",
    category: "Bathrooms",
  },
  {
    url: "/images/bedroom-1-balcony.jpeg",
    caption: "Mist View balcony · first-floor bedroom · last light on the hills",
    category: "Views & Outdoor",
  },
  {
    url: "/images/bedroom-2.jpeg",
    caption: "Valley View · first-floor bedroom · bright, cosy & warm-lit",
    category: "Bedrooms",
  },
  {
    url: "/images/bedroom-3.jpeg",
    caption: "Bedroom 3 · marble wardrobes & warm lamps",
    category: "Bedrooms",
  },
  {
    url: "/images/bedroom-3-balcony.jpeg",
    caption: "Master Suite · the balcony view at night",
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

// ── Room-wise gallery — the "Rooms" album groups photos floor by floor ──
// Mirrors the booking rate cards: ground floor ₹3,500 · first floor ₹4,000 · master suite ₹4,500.
// When new room-wise photos arrive, append them here with the right group.
export type RoomPhotoGroup = "Ground Floor Rooms" | "First Floor Rooms" | "Master Suite";

export type RoomPhoto = {
  url: string;
  caption: string;
  group: RoomPhotoGroup;
};

export const ROOM_PHOTO_GROUPS: RoomPhotoGroup[] = [
  "Ground Floor Rooms",
  "First Floor Rooms",
  "Master Suite",
];

export const ROOM_PHOTOS: RoomPhoto[] = [
  // Ground-floor bedrooms — ₹3,500/night rate card (2 bedrooms)
  {
    url: "/images/gf-bedroom-1.jpeg",
    caption: "Tea View · Ground Floor Bedroom 1 · double bed & TV wall",
    group: "Ground Floor Rooms",
  },
  {
    url: "/images/gf-bedroom-1-2.jpeg",
    caption: "Tea View · Ground Floor Bedroom 1 · bright & homey",
    group: "Ground Floor Rooms",
  },
  {
    url: "/images/gf-bedroom-2.jpeg",
    caption: "Garden View · Ground Floor Bedroom 2 · double bed & wardrobe nook",
    group: "Ground Floor Rooms",
  },
  {
    url: "/images/gf-bedroom-2-bathroom.jpeg",
    caption: "Garden View · Ground Floor Bedroom 2 · attached bathroom & toilet",
    group: "Ground Floor Rooms",
  },
  // First-floor bedrooms with balcony — ₹4,000/night rate card (2 bedrooms)
  {
    url: "/images/bedroom-1.jpeg",
    caption: "Mist View · First Floor Bedroom 1 · mountain-view double at dusk",
    group: "First Floor Rooms",
  },
  {
    url: "/images/bedroom-1-balcony.jpeg",
    caption: "Mist View · First Floor Bedroom 1 · private balcony chairs, last light on the hills",
    group: "First Floor Rooms",
  },
  {
    url: "/images/bedroom-2.jpeg",
    caption: "Valley View · First Floor Bedroom 2 · bright, cosy & warm-lit",
    group: "First Floor Rooms",
  },
  // Master suite (suit room) with balcony — ₹4,500/night rate card (1 bedroom)
  {
    url: "/images/bedroom-3.jpeg",
    caption: "Master Suite · marble wardrobes & warm lamps",
    group: "Master Suite",
  },
  {
    url: "/images/bedroom-3-alt.jpeg",
    caption: "Master Suite · second angle with overhead cabinets",
    group: "Master Suite",
  },
  {
    url: "/images/bedroom-3-sitting.jpeg",
    caption: "Master Suite · in-room sitting corner for slow evenings",
    group: "Master Suite",
  },
  {
    url: "/images/bedroom-3-balcony.jpeg",
    caption: "Master Suite · balcony over the tea slopes at night",
    group: "Master Suite",
  },
  {
    url: "/images/bathroom-1.jpeg",
    caption: "Master Suite · attached bathroom, 24×7 hot water",
    group: "Master Suite",
  },
];

// ── Curated Guest Moments — real guest memories captured at VC Cottages ──
export type GuestMoment = {
  url: string;
  caption: string;
  guest?: string;
  date?: string;
};

export const GUEST_MOMENTS: GuestMoment[] = [
  {
    url: "/images/guest-moments/terrace-view-deck-morning.jpg",
    caption: "Morning tea with 360° Nilgiri views on the rooftop terrace deck — Shared by Suresh & Family",
    guest: "Suresh & Family",
  },
  {
    url: "/images/guest-moments/Exterior.png",
    caption: "Panoramic cottage view nestled among Nilgiris tea plantations — Shared by Ananya M.",
    guest: "Ananya M.",
  },
  {
    url: "/images/guest-moments/bedroom-cozy-morning.jpg",
    caption: "Cozy morning warmth in the wooden bedroom suite — Shared by Karthik R.",
    guest: "Karthik R.",
  },
  {
    url: "/images/guest-moments/terrace-landscape-view.jpg",
    caption: "Panoramic vistas of mist-draped tea estates from the deck — Shared by Priya & Friends",
    guest: "Priya & Friends",
  },
  {
    url: "/images/guest-moments/villa-exterior-sunlight.jpg",
    caption: "Golden afternoon sunlight falling across the cottage and lawns — Shared by Vikram N.",
    guest: "Vikram N.",
  },
  {
    url: "/images/guest-moments/terrace-view-deck-hills.jpg",
    caption: "Unwinding on the terrace as the afternoon breeze sweeps the valley — Shared by Deepak S.",
    guest: "Deepak S.",
  },
  {
    url: "/images/guest-moments/villa-misty-facade.jpeg",
    caption: "Misty mountain atmosphere surrounding the serene retreat — Shared by Meera & Rahul",
    guest: "Meera & Rahul",
  },
];

export type Review = {
  id?: string;
  name: string;
  city?: string | null;
  date?: string | null;
  stayDate?: string | null;
  stayType?: string | null;
  rating: number;
  text: string;
  avatarHue?: number;
  status?: string;
  postedToGoogle?: boolean;
  source?: string;
  helpfulCount?: number;
  createdAt?: string | Date;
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
    text: "Perfect anniversary stay. A setup of fresh Nilgiris flowers and a cake was waiting in our room on arrival — thoughtful touches everywhere. The tea slopes, the bonfire, the mist — pure nature as promised. Direct booking got us the best rate too.",
    avatarHue: 350,
  },
  {
    name: "Karan Malhotra",
    city: "Chandigarh",
    date: "August 2026",
    rating: 4,
    text: "Gorgeous property with killer mountain views. The estate lane is narrow — take a sedan, or call ahead and Reception arranges a pickup from Coonoor station. Attached bathrooms were spotless, hot water round the clock. Kids loved the bonfire evenings.",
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
    text: "Booked direct for a week-long writing retreat. Quiet, warm, and the balcony table above the tea plantation became my office. Couldn't recommend more for anyone needing to disconnect — nature genuinely feels like home here.",
    avatarHue: 260,
  },
];

export type Amenity = { icon: string; label: string; note?: string };

export const AMENITIES: Amenity[] = [
  { icon: "Mountain", label: "Mountain & tea-plantation views", note: "Open landscapes & tea estates all around — every bedroom faces the valley" },
  { icon: "KeyRound", label: "Free separate driver room", note: "With every entire-villa booking — drivers stay free" },
  { icon: "Wifi", label: "Free high-speed Wi-Fi · 40 Mbps", note: "Workation friendly" },
  { icon: "Tv", label: "Wall-mounted TV in every bedroom", note: "With room heaters & premium linen" },
  { icon: "ChefHat", label: "Home-style cook on request", note: "Nilgiris & South Indian menus" },
  { icon: "Car", label: "Free on-site parking", note: "2 cars under the porch" },
  { icon: "UtensilsCrossed", label: "Fully equipped kitchen", note: "Filter coffee & tea box on us" },
  { icon: "BedDouble", label: "5 comfortable bedrooms · 7 beds", note: "Premium linen & room heaters" },
  { icon: "ShowerHead", label: "5 attached bathrooms · 24×7 hot water", note: "Every bedroom has its own bathroom & toilet" },
  { icon: "FlameKindling", label: "Bonfire corner", note: "Included with the entire villa · on request for bedroom stays" },
  { icon: "Telescope", label: "Rooftop terrace · 360° view deck", note: "Sunrise, sunset & valley views" },
  { icon: "Trees", label: "Tea-plantation walking trail", note: "Guided estate walk at 7 AM" },
  { icon: "Shield", label: "Clean & allergen-free hygiene", note: "Smoke-free interiors · no pets allowed" },
  { icon: "WashingMachine", label: "Housekeeping & laundry", note: "Daily light housekeeping" },
  { icon: "Music", label: "Board games & books", note: "Bluetooth speaker on request" },
  { icon: "Sparkles", label: "Caretaker on site", note: "Murugan — Tamil, Hindi & English" },
];

export const HIGHLIGHTS = [
  {
    icon: "CliffsideDeck",
    title: "Balcony above the mist",
    text: "First-floor balconies hover over the tea plantation — sunrise chai, evening mist that fills the valley like a bowl of milk, and blankets on tap.",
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
    q: "How do I reach VC Cottages?",
    a: "We're about 2.5–3 hrs (70 km) from Coimbatore International Airport, 10 minutes from Coonoor railway station, and 20 minutes from Ooty town via NH181. The Nilgiri Mountain Railway toy train from Mettupalayam to Coonoor takes ~3.5 hrs — book NMR seats a few weeks ahead, it's an experience in itself. Send us your ETA on WhatsApp and we'll meet you at the gate; station pickup is free, airport pickup can be arranged on request — ask us for the current fare.",
  },
  {
    q: "Is food included in the tariff?",
    a: "Yes — breakfast is on the house for every booking, bedroom or entire villa. A complimentary home-style Nilgiris breakfast is served each morning. Lunch and dinner can be ordered from our in-house kitchen menu — pay per meal directly to the cook. A bonfire BBQ dinner can be pre-booked for ₹800 per person, and our homemade chocolate is always on the house.",
  },
  {
    q: "We're driving down — can our drivers stay over?",
    a: "Yes. With an entire-villa booking your drivers get their own separate room on the property, free of charge — they don't count towards the 20 guests. For single-bedroom bookings the driver room isn't included.",
  },
  {
    q: "What is the cancellation policy?",
    a: "Free cancellation up to 24 hours before check-in — full refund, no questions asked. Cancellations within 24 hours of check-in and no-shows are non-refundable.",
  },
  {
    q: "Is the villa suitable for children, and what is your pet policy?",
    a: "Children are warmly welcomed — we keep a cot, high chair and board games. Note that the terraced grounds have a few steps, so toddlers need supervision outdoors. To preserve a clean, allergen-free environment for all guests, pets are not permitted at the property.",
  },
  {
    q: "Do you have good Wi-Fi for remote work?",
    a: "Yes — free fibre-backed 40 Mbps Wi-Fi with a power backup that keeps the router and lights running through outages. The dining nook makes a bright work spot, and the mist-view bedroom has its own desk.",
  },
  {
    q: "What's the weather like, and do mobile networks work?",
    a: "Coonoor sits at ~1,850 m, so nights are cool year-round (10–18°C) — carry a light jacket even in summer. Jio and Airtel work reliably at the property; BSNL is patchy. And yes, the mist is a real feature: most evenings the valley fills up around 5 PM — the famous Nilgiris mist rolling right over the balconies.",
  },
] as const;

// ─── Date helpers (all dates are local "YYYY-MM-DD" strings) ───

/** Return today's date string in Asia/Kolkata (IST) time zone. */
export function todayIST(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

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
  mode: BookingMode = "villa",
  roomTypeId?: string | null
): Quote | null {
  const nights = nightsBetween(checkIn, checkOut);
  if (
    nights < minNightsFor(mode) ||
    nights > COTTAGE.maxNights ||
    guests < 1 ||
    guests > maxGuestsFor(mode)
  )
    return null;

  const nightRate = mode === "room" ? roomTypeById(roomTypeId).rate : PRICING.villaNight;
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
