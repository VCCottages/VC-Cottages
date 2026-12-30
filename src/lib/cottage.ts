// ─── VC Cottages — multi-property portfolio, pricing engine & shared helpers ───

import { PropertyId } from "./store";
export type { PropertyId } from "./store";

// ── Parent Brand Info ──
export const BRAND = {
  name: "VC Cottages",
  tagline: "Hilltop Sanctuaries · Homely Stays · Relaxed Moments",
  region: "Coonoor, The Nilgiris",
  whatsapp: "918903559077",
  phone: "+91 89035 59077",
  altPhone: "+91 94893 92414",
  phones: ["+91 89035 59077", "+91 94893 92414", "+91 98657 02033"] as const,
  email: "vccottageooty@gmail.com",
  gstin: "33AIBPC7538G1ZL",
  googleReviewUrl:
    process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ||
    (process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID
      ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID)}`
      : "https://www.google.com/maps/search/?api=1&query=VC+Cottages+Bengal+7+Acre+Coonoor"),
  host: {
    name: "Reception",
    initials: "R",
    joined: "Hosting since 2021",
    bio: "Our front-desk Reception team looks after everything across VC Cottages — check-in and check-out, breakfast menus, bonfire evenings, pickups from Coonoor station and honest local tips on tea stalls, toy-train timings and mist-view points only locals know. Message us on WhatsApp any time; a real person answers, usually within the hour.",
  },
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

export type BookingMode = "room" | "villa";
export type FloorId = "ground" | "first";

export type RoomSelectionItem = {
  roomTypeId: string;
  quantity: number;
};

export type RoomType = {
  id: string;
  label: string;
  detail: string;
  rate: number; // per night
  count: number; // bedrooms of this type
  propertyId: PropertyId;
};

export type Room = {
  id: string;
  floor: FloorId;
  label: string;
  bed?: string;
  detail: string;
  rate: number;
  photo: string;
  roomTypeId: string;
};

export type Floor = {
  id: FloorId;
  label: string;
  tagline: string;
  rooms: Room[];
};

export type Photo = {
  url: string;
  caption: string;
  category: "Exterior" | "Living" | "Bedrooms" | "Bathrooms" | "Dining" | "Views & Outdoor";
};

export type RoomPhotoGroup = "Ground Floor Rooms" | "First Floor Rooms" | "Master Suite";

export type RoomPhoto = {
  url: string;
  caption: string;
  group: RoomPhotoGroup;
};

export type GuestMoment = {
  url: string;
  caption: string;
  guest?: string;
  date?: string;
};

export type Amenity = { icon: string; label: string; note?: string };

export type Highlight = {
  icon: string;
  title: string;
  text: string;
};

export type PropertyPricing = {
  roomNightFrom: number;
  roomMaxGuests: number;
  extraMattressFee: number;
  villaNight: number;
  villaIncludedGuests: number;
  villaMaxGuests: number;
  extraGuestFee: number;
  advancePercent: number;
  villaPerkNote: string;
};

export type Property = {
  id: PropertyId;
  name: string;
  shortName: string;
  tagline: string;
  location: string;
  region: string;
  description: string;
  propertyType: string;
  bedrooms: number;
  beds: number;
  baths: number;
  maxGuests: number;
  includedGuests: number;
  minNights: number;
  minNightsRoom: number;
  maxNights: number;
  responseTime: string;
  checkInWindow: string;
  checkOutTime: string;
  whatsapp: string;
  phone: string;
  altPhone: string;
  phones: readonly string[];
  email: string;
  address: string;
  mapEmbed: string;
  gstin: string;
  googleReviewUrl: string;
  host: typeof BRAND.host;
  pricing: PropertyPricing;
  roomTypes: RoomType[];
  floors: Floor[];
  heroImage: string;
  heroImageHover: string;
  panoramaEmbed?: string;
  panoramaPoster?: string;
  photos: Photo[];
  roomPhotos: RoomPhoto[];
  guestMoments: GuestMoment[];
};

// ── Property 1: VC Royal Misty Retreat ──
export const ROOM_TYPES_MISTY: RoomType[] = [
  {
    id: "gf-bedroom",
    label: "Deluxe Double Room",
    detail: "Step-free ground floor bedroom — double bed, attached bathroom, garden & sit-out access",
    rate: 2750,
    count: 2,
    propertyId: "ooty-royal-misty",
  },
  {
    id: "ff-balcony",
    label: "Super Deluxe Balcony Room",
    detail: "First-floor bedroom with a private balcony, mist & valley views, attached bathroom",
    rate: 3250,
    count: 2,
    propertyId: "ooty-royal-misty",
  },
  {
    id: "ff-master-suite",
    label: "Royal Master Suite",
    detail: "Our largest luxury suite with private balcony, sitting lounge, wardrobes & attached bath",
    rate: 3750,
    count: 1,
    propertyId: "ooty-royal-misty",
  },
];

export const FLOORS_MISTY: Floor[] = [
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
        rate: 2750,
        photo: "/images/royal-misty/gf-bedroom-1.webp",
        roomTypeId: "gf-bedroom",
      },
      {
        id: "gf-2",
        floor: "ground",
        label: "Deluxe Double",
        bed: "Tea Walk Access",
        detail: "Double bed & wardrobe nook · attached bathroom · step-free garden access",
        rate: 2750,
        photo: "/images/royal-misty/gf-bedroom-2.webp",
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
        rate: 3250,
        photo: "/images/royal-misty/bedroom-1.webp",
        roomTypeId: "ff-balcony",
      },
      {
        id: "ff-2",
        floor: "first",
        label: "Super Deluxe Balcony",
        bed: "Valley View",
        detail: "Bright & cosy with a private balcony over valley views · attached bathroom",
        rate: 3250,
        photo: "/images/royal-misty/bedroom-2.webp",
        roomTypeId: "ff-balcony",
      },
      {
        id: "ff-suite",
        floor: "first",
        label: "Royal Master Suite",
        bed: "Balcony Lounge",
        detail: "Our largest bedroom — sitting lounge, wardrobes, private balcony & attached bath",
        rate: 3750,
        photo: "/images/royal-misty/bedroom-3.webp",
        roomTypeId: "ff-master-suite",
      },
    ],
  },
];

export const PHOTOS_MISTY: Photo[] = [
  {
    url: "/images/royal-misty/exterior.webp",
    caption: "The retreat facade on a Coonoor evening",
    category: "Exterior",
  },
  {
    url: "/images/royal-misty/guest-moments/villa-misty-facade.webp",
    caption: "Misty mountain atmosphere surrounding the serene retreat",
    category: "Exterior",
  },
  {
    url: "/images/royal-misty/gf-living-1.webp",
    caption: "Ground-floor living, dining & hall",
    category: "Living",
  },
  {
    url: "/images/royal-misty/gf-bedroom-1.webp",
    caption: "Tea View · ground-floor bedroom · bright & homey",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-misty/bedroom-1.webp",
    caption: "Mist View · first-floor bedroom · mountain view at dusk",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-misty/terrace-view-deck.webp",
    caption: "Rooftop deck · 360° hills & tea-plantation views",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-misty/bonfire.webp",
    caption: "Bonfire corner · chairs around the flames",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-misty/gf-bedroom-2.webp",
    caption: "Garden View · ground-floor bedroom · double bed & wardrobe nook",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-misty/hall-1.webp",
    caption: "The grand living hall — sofas, lounge & dining area",
    category: "Living",
  },
  {
    url: "/images/royal-misty/hall-2.webp",
    caption: "Spacious TV lounge & staircase to the first floor",
    category: "Living",
  },
  {
    url: "/images/royal-misty/exterior-2.webp",
    caption: "Evening light over the home & the tea bushes",
    category: "Exterior",
  },
  {
    url: "/images/royal-misty/sit-out-portico.webp",
    caption: "The sit-out portico, lit up for the evening",
    category: "Exterior",
  },
  {
    url: "/images/royal-misty/gf-bedroom-1-2.webp",
    caption: "Tea View · ground-floor bedroom · double bed & TV wall",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-misty/gf-bedroom-2-bathroom.webp",
    caption: "Garden View · ground-floor bedroom · attached bathroom & toilet",
    category: "Bathrooms",
  },
  {
    url: "/images/royal-misty/bedroom-1-balcony.webp",
    caption: "Mist View balcony · first-floor bedroom · last light on the hills",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-misty/bedroom-2.webp",
    caption: "Valley View · first-floor bedroom · bright, cosy & warm-lit",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-misty/bedroom-3.webp",
    caption: "Bedroom 3 · marble wardrobes & warm lamps",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-misty/bedroom-3-balcony.webp",
    caption: "Master Suite · the balcony view at night",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-misty/bedroom-3-alt.webp",
    caption: "Bedroom 3 · second angle with overhead cabinets",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-misty/bedroom-3-sitting.webp",
    caption: "In-room sitting corner for slow evenings",
    category: "Living",
  },
  {
    url: "/images/royal-misty/bathroom-1.webp",
    caption: "Attached bathroom · 24×7 hot water",
    category: "Bathrooms",
  },
  {
    url: "/images/royal-misty/passage.webp",
    caption: "First-floor passage, softly lit",
    category: "Living",
  },
  {
    url: "/images/royal-misty/guest-moments/terrace-view-deck-morning.webp",
    caption: "Morning views across the Nilgiris from the rooftop terrace deck",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-misty/guest-moments/exterior.webp",
    caption: "Panoramic cottage view nestled among Nilgiris tea plantations",
    category: "Exterior",
  },
  {
    url: "/images/royal-misty/guest-moments/bedroom-cozy-morning.webp",
    caption: "Warm morning light in the wooden bedroom suite",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-misty/guest-moments/terrace-landscape-view.webp",
    caption: "Panoramic vistas of mist-draped tea estates from the deck",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-misty/guest-moments/villa-exterior-sunlight.webp",
    caption: "Afternoon sunlight falling across the cottage and lawns",
    category: "Exterior",
  },
  {
    url: "/images/royal-misty/guest-moments/terrace-view-deck-hills.webp",
    caption: "Hilltop terrace overlooking the Coonoor valley",
    category: "Views & Outdoor",
  },
];

export const ROOM_PHOTOS_MISTY: RoomPhoto[] = [
  {
    url: "/images/royal-misty/gf-bedroom-1.webp",
    caption: "Tea View · Ground Floor Bedroom 1 · double bed & TV wall",
    group: "Ground Floor Rooms",
  },
  {
    url: "/images/royal-misty/gf-bedroom-1-2.webp",
    caption: "Tea View · Ground Floor Bedroom 1 · bright & homey",
    group: "Ground Floor Rooms",
  },
  {
    url: "/images/royal-misty/gf-bedroom-2.webp",
    caption: "Garden View · Ground Floor Bedroom 2 · double bed & wardrobe nook",
    group: "Ground Floor Rooms",
  },
  {
    url: "/images/royal-misty/gf-bedroom-2-bathroom.webp",
    caption: "Garden View · Ground Floor Bedroom 2 · attached bathroom & toilet",
    group: "Ground Floor Rooms",
  },
  {
    url: "/images/royal-misty/bedroom-1.webp",
    caption: "Mist View · First Floor Bedroom 1 · mountain-view double at dusk",
    group: "First Floor Rooms",
  },
  {
    url: "/images/royal-misty/bedroom-1-balcony.webp",
    caption: "Mist View · First Floor Bedroom 1 · private balcony chairs, last light on the hills",
    group: "First Floor Rooms",
  },
  {
    url: "/images/royal-misty/bedroom-2.webp",
    caption: "Valley View · First Floor Bedroom 2 · bright, cosy & warm-lit",
    group: "First Floor Rooms",
  },
  {
    url: "/images/royal-misty/bedroom-3.webp",
    caption: "Master Suite · marble wardrobes & warm lamps",
    group: "Master Suite",
  },
  {
    url: "/images/royal-misty/bedroom-3-alt.webp",
    caption: "Master Suite · second angle with overhead cabinets",
    group: "Master Suite",
  },
  {
    url: "/images/royal-misty/bedroom-3-sitting.webp",
    caption: "Master Suite · in-room sitting corner for slow evenings",
    group: "Master Suite",
  },
  {
    url: "/images/royal-misty/bedroom-3-balcony.webp",
    caption: "Master Suite · balcony over the tea slopes at night",
    group: "Master Suite",
  },
  {
    url: "/images/royal-misty/bathroom-1.webp",
    caption: "Master Suite · attached bathroom, 24×7 hot water",
    group: "Master Suite",
  },
];

export const GUEST_MOMENTS_MISTY: GuestMoment[] = [];

// ── Property 2: VC Royal Blossom Villa ──
export const ROOM_TYPES_BLOSSOM: RoomType[] = [
  {
    id: "rb-gf-bedroom",
    label: "Deluxe Garden Bedroom",
    detail: "Step-free ground-floor bedroom — double bed, attached bathroom, garden & sit-out access",
    rate: 2500,
    count: 2,
    propertyId: "vc-royal-blossom",
  },
  {
    id: "rb-ff-balcony",
    label: "Super Deluxe Balcony Bedroom",
    detail: "First-floor bedroom with private balcony, valley & mist views, attached bathroom",
    rate: 3000,
    count: 2,
    propertyId: "vc-royal-blossom",
  },
];

export const FLOORS_BLOSSOM: Floor[] = [
  {
    id: "ground",
    label: "Ground Floor",
    tagline: "Step-free, opens to blossom garden sit-outs",
    rooms: [
      {
        id: "rb-gf-1",
        floor: "ground",
        label: "Deluxe Garden 1",
        bed: "Blossom Sit-out",
        detail: "Double bed · attached bath · step-free garden access",
        rate: 2500,
        photo: "/images/royal-blossom/gf-bedroom-1.webp",
        roomTypeId: "rb-gf-bedroom",
      },
      {
        id: "rb-gf-2",
        floor: "ground",
        label: "Deluxe Garden 2",
        bed: "Lawn View",
        detail: "Double bed · attached bath · peaceful garden atmosphere",
        rate: 2500,
        photo: "/images/royal-blossom/gf-bedroom-2.webp",
        roomTypeId: "rb-gf-bedroom",
      },
    ],
  },
  {
    id: "first",
    label: "First Floor",
    tagline: "Private balconies overlooking tea slopes & valley mist",
    rooms: [
      {
        id: "rb-ff-1",
        floor: "first",
        label: "Super Deluxe Balcony 1",
        bed: "Valley Mist View",
        detail: "Cosy double with a private balcony · mist & hills view · attached bath",
        rate: 3000,
        photo: "/images/royal-blossom/ff-bedroom-1.webp",
        roomTypeId: "rb-ff-balcony",
      },
      {
        id: "rb-ff-2",
        floor: "first",
        label: "Super Deluxe Balcony 2",
        bed: "Mountain View",
        detail: "Warm Nilgiris light · private balcony · attached bathroom",
        rate: 3000,
        photo: "/images/royal-blossom/ff-bedroom-2.webp",
        roomTypeId: "rb-ff-balcony",
      },
    ],
  },
];

export const PHOTOS_BLOSSOM: Photo[] = [
  {
    url: "/images/royal-blossom/exterior.webp",
    caption: "VC Royal Blossom Villa — scenic hillside facade amidst Nilgiris tea estates",
    category: "Exterior",
  },
  {
    url: "/images/royal-blossom/exterior-night.webp",
    caption: "Atmospheric evening illumination across the villa and lawns",
    category: "Exterior",
  },
  {
    url: "/images/royal-blossom/villa-front-view.webp",
    caption: "Front villa architecture surrounded by Coonoor flora",
    category: "Exterior",
  },
  {
    url: "/images/royal-blossom/villa-side-view.webp",
    caption: "Side facade showcasing private balconies and garden level",
    category: "Exterior",
  },
  {
    url: "/images/royal-blossom/villa-view-ff.webp",
    caption: "First-floor balcony and bedroom elevation",
    category: "Exterior",
  },
  {
    url: "/images/royal-blossom/drone-view-top.webp",
    caption: "Aerial top-down drone view of the villa and private grounds",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/drone-view-1.webp",
    caption: "Aerial drone vista — sweeping Nilgiris tea plantation slopes",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/drone-view-2.webp",
    caption: "Drone perspective overlooking mist-kissed Coonoor mountain ridges",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/drone-view-3.webp",
    caption: "Wide aerial view capturing rolling clouds and pristine greenery",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/drone-view-4.webp",
    caption: "Hilltop setting nestled quietly within Bengal 7 Acre",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/drone-view-5.webp",
    caption: "Expansive green valley views surrounding the property",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/drone-view-6.webp",
    caption: "Bird's-eye panorama of VC Royal Blossom Villa",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/terrace-front-view.webp",
    caption: "Front terrace panorama overlooking rolling valleys and green mountains",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/terrace-view.webp",
    caption: "Panoramic terrace view deck — breathtaking 360° Nilgiris vistas",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/terrace-side-view.webp",
    caption: "Side terrace vantage point with cool mountain breeze",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/terrace-back-view.webp",
    caption: "Rear terrace view surrounded by tall trees and lush vegetation",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/terrace-view-top.webp",
    caption: "Upper terrace vantage point overlooking tea hills and blue skies",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/ff-terrace-view.webp",
    caption: "First-floor terrace panorama — misty tea slopes in the cool morning air",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/ff-terrace-view-2.webp",
    caption: "First-floor terrace deck — panoramic green hills of Coonoor",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/ff-terrace-view-3.webp",
    caption: "First-floor terrace viewpoint looking out toward the peaceful valley",
    category: "Views & Outdoor",
  },
  {
    url: "/images/royal-blossom/gf-living-area.webp",
    caption: "Spacious ground-floor living area & lounge for family gatherings",
    category: "Living",
  },
  {
    url: "/images/royal-blossom/gf-living-2.webp",
    caption: "Cozy sofa seating and living lounge for evening tea and board games",
    category: "Living",
  },
  {
    url: "/images/royal-blossom/gf-bedroom-1.webp",
    caption: "Deluxe Garden Bedroom 1 — bright, step-free with warm Nilgiris lighting",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-blossom/gf-bedroom-1-bathroom.webp",
    caption: "Deluxe Garden Bedroom 1 — attached bathroom with 24×7 hot water",
    category: "Bathrooms",
  },
  {
    url: "/images/royal-blossom/gf-bedroom-2.webp",
    caption: "Deluxe Garden Bedroom 2 — peaceful garden views and plush double bed",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-blossom/gf-bedroom-2-alt.webp",
    caption: "Deluxe Garden Bedroom 2 — second angle showing bed and wardrobe",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-blossom/gf-bedroom-2-bathroom.webp",
    caption: "Deluxe Garden Bedroom 2 — modern attached bathroom fittings",
    category: "Bathrooms",
  },
  {
    url: "/images/royal-blossom/ff-bedroom-1.webp",
    caption: "Super Deluxe Balcony Bedroom 1 — private terrace access with valley mist views",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-blossom/ff-bedroom-1-wardrobe.webp",
    caption: "Super Deluxe Balcony Bedroom 1 — wardrobe & in-room comfort",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-blossom/ff-bedroom-1-alt.webp",
    caption: "Super Deluxe Balcony Bedroom 1 — wide angle room interior",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-blossom/ff-bedroom-2.webp",
    caption: "Super Deluxe Balcony Bedroom 2 — bright mountain sunrise double bedroom",
    category: "Bedrooms",
  },
  {
    url: "/images/royal-blossom/ff-bedroom-2-alt.webp",
    caption: "Super Deluxe Balcony Bedroom 2 — balcony view double bed",
    category: "Bedrooms",
  },
];

export const ROOM_PHOTOS_BLOSSOM: RoomPhoto[] = [
  {
    url: "/images/royal-blossom/gf-bedroom-1.webp",
    caption: "Deluxe Garden Bedroom 1 · Ground floor double bed",
    group: "Ground Floor Rooms",
  },
  {
    url: "/images/royal-blossom/gf-bedroom-1-bathroom.webp",
    caption: "Deluxe Garden Bedroom 1 · Attached bathroom & 24×7 hot water",
    group: "Ground Floor Rooms",
  },
  {
    url: "/images/royal-blossom/gf-bedroom-2.webp",
    caption: "Deluxe Garden Bedroom 2 · Ground floor garden room",
    group: "Ground Floor Rooms",
  },
  {
    url: "/images/royal-blossom/gf-bedroom-2-alt.webp",
    caption: "Deluxe Garden Bedroom 2 · Bed & wardrobe angle",
    group: "Ground Floor Rooms",
  },
  {
    url: "/images/royal-blossom/gf-bedroom-2-bathroom.webp",
    caption: "Deluxe Garden Bedroom 2 · Attached bathroom",
    group: "Ground Floor Rooms",
  },
  {
    url: "/images/royal-blossom/ff-bedroom-1.webp",
    caption: "Super Deluxe Balcony Bedroom 1 · First floor mist view",
    group: "First Floor Rooms",
  },
  {
    url: "/images/royal-blossom/ff-bedroom-1-wardrobe.webp",
    caption: "Super Deluxe Balcony Bedroom 1 · Room interior & wardrobe",
    group: "First Floor Rooms",
  },
  {
    url: "/images/royal-blossom/ff-bedroom-1-alt.webp",
    caption: "Super Deluxe Balcony Bedroom 1 · Alternate angle",
    group: "First Floor Rooms",
  },
  {
    url: "/images/royal-blossom/ff-bedroom-2.webp",
    caption: "Super Deluxe Balcony Bedroom 2 · First floor mountain view",
    group: "First Floor Rooms",
  },
  {
    url: "/images/royal-blossom/ff-bedroom-2-alt.webp",
    caption: "Super Deluxe Balcony Bedroom 2 · Balcony view bed",
    group: "First Floor Rooms",
  },
  {
    url: "/images/royal-blossom/ff-terrace-view.webp",
    caption: "Super Deluxe Balcony · Private terrace vista over tea slopes",
    group: "First Floor Rooms",
  },
];

export const GUEST_MOMENTS_BLOSSOM: GuestMoment[] = [];

export const PROPERTY_MISTY: Property = {
  id: "ooty-royal-misty",
  name: "VC Royal Misty Retreat",
  shortName: "Royal Misty Retreat",
  tagline: "A Homely Stay · Peaceful Vibes · Relaxed Moments",
  location: "Bengal 7 Acre, near Bengal Tea Factory, Coonoor",
  region: "Coonoor, The Nilgiris",
  description:
    "Set on a quiet lane at 1,850 m above sea level on Bengal 7 Acre, just past the Bengal Tea Factory in Coonoor, VC Royal Misty Retreat is a homely hill retreat wrapped in greenery. All five comfortable bedrooms come with their own attached bathroom and toilet, and open onto mountain, valley and tea-plantation views — mist rolls over the balcony almost every evening, and the bonfire corner keeps chilly Nilgiris nights warm. Book individual bedrooms or reserve the whole 5-bedroom villa for your private group (starts from 10 adults, up to 15 adults; extra adults at ₹500/adult per night) — complimentary home-style breakfast with every booking, and a free separate driver room when you take the villa.",
  propertyType: "5-bedroom retreat · all attached baths",
  bedrooms: 5,
  beds: 7,
  baths: 5,
  maxGuests: 15,
  includedGuests: 10,
  minNights: 1,
  minNightsRoom: 1,
  maxNights: 14,
  responseTime: "within an hour",
  checkInWindow: "12:00 PM",
  checkOutTime: "11:00 AM",
  whatsapp: BRAND.whatsapp,
  phone: BRAND.phone,
  altPhone: BRAND.altPhone,
  phones: BRAND.phones,
  email: BRAND.email,
  address: "Bengal 7 Acre, near Bengal Tea Factory, Coonoor, The Nilgiris, Tamil Nadu",
  mapEmbed:
    "https://www.openstreetmap.org/export/embed.html?bbox=76.7415%2C11.3223%2C76.7815%2C11.3623&layer=mapnik&marker=11.342329%2C76.761467",
  gstin: BRAND.gstin,
  googleReviewUrl: BRAND.googleReviewUrl,
  host: BRAND.host,
  pricing: {
    roomNightFrom: 2750,
    roomMaxGuests: 3,
    extraMattressFee: 500,
    villaNight: 16000,
    villaIncludedGuests: 10,
    villaMaxGuests: 15,
    extraGuestFee: 500,
    advancePercent: 25,
    villaPerkNote: "Starts from 10 adults · extra adults at ₹500/night · complimentary breakfast, bonfire, extra beds & free driver room included",
  },
  roomTypes: ROOM_TYPES_MISTY,
  floors: FLOORS_MISTY,
  heroImage: "/images/royal-misty/exterior.webp",
  heroImageHover: "/images/royal-misty/exterior-2.webp",
  panoramaEmbed: "https://panoraven.com/en/embed/tByLjWWNj3",
  panoramaPoster: "/images/royal-misty/terrace-view-deck.webp",
  photos: PHOTOS_MISTY,
  roomPhotos: ROOM_PHOTOS_MISTY,
  guestMoments: GUEST_MOMENTS_MISTY,
};

export const PROPERTY_BLOSSOM: Property = {
  id: "vc-royal-blossom",
  name: "VC Royal Blossom Villa",
  shortName: "Royal Blossom Villa",
  tagline: "Serene Hillside Villa · Blossom Garden · Mountain Mist",
  location: "Bengal 7 Acre, Coonoor (Within 1 km of Bengal Tea Factory)",
  region: "Coonoor, The Nilgiris",
  description:
    "Set peacefully within a 1 km radius of Bengal Tea Factory in Coonoor, VC Royal Blossom Villa is an intimate 4-bedroom sanctuary surrounded by lush tea gardens and fresh mountain air. Featuring 2 step-free ground-floor bedrooms with garden access and 2 first-floor bedrooms with private balconies overlooking misty valleys, it offers the ultimate homely getaway. Book individual bedrooms or reserve the full 4-bedroom villa for your private group (starts from 12 adults, up to 16 adults; extra adults at ₹500/adult per night) with complimentary breakfast, an extra bed for each room, a warm bonfire corner and driver accommodation.",
  propertyType: "4-bedroom villa · all attached baths",
  bedrooms: 4,
  beds: 5,
  baths: 4,
  maxGuests: 16,
  includedGuests: 12,
  minNights: 1,
  minNightsRoom: 1,
  maxNights: 14,
  responseTime: "within an hour",
  checkInWindow: "12:00 PM",
  checkOutTime: "11:00 AM",
  whatsapp: BRAND.whatsapp,
  phone: BRAND.phone,
  altPhone: BRAND.altPhone,
  phones: BRAND.phones,
  email: BRAND.email,
  address: "Bengal 7 Acre (Within 1 km radius), Coonoor, The Nilgiris, Tamil Nadu",
  mapEmbed:
    "https://www.openstreetmap.org/export/embed.html?bbox=76.7415%2C11.3223%2C76.7815%2C11.3623&layer=mapnik&marker=11.342329%2C76.761467",
  gstin: BRAND.gstin,
  googleReviewUrl: BRAND.googleReviewUrl,
  host: BRAND.host,
  pricing: {
    roomNightFrom: 2500,
    roomMaxGuests: 3,
    extraMattressFee: 400,
    villaNight: 12500,
    villaIncludedGuests: 12,
    villaMaxGuests: 16,
    extraGuestFee: 500,
    advancePercent: 25,
    villaPerkNote: "Starts from 12 adults · extra adults at ₹500/night · complimentary breakfast & one additional bed for each room included",
  },
  roomTypes: ROOM_TYPES_BLOSSOM,
  floors: FLOORS_BLOSSOM,
  heroImage: "/images/royal-blossom/exterior.webp",
  heroImageHover: "/images/royal-blossom/exterior-night.webp",
  panoramaEmbed: "https://panoraven.com/en/embed/tByLjWWNj3",
  panoramaPoster: "/images/royal-misty/terrace-view-deck.webp",
  photos: PHOTOS_BLOSSOM,
  roomPhotos: ROOM_PHOTOS_BLOSSOM,
  guestMoments: GUEST_MOMENTS_BLOSSOM,
};

export const PROPERTIES: Property[] = [PROPERTY_MISTY, PROPERTY_BLOSSOM];

export function getProperty(id?: PropertyId | string | null): Property {
  return PROPERTIES.find((p) => p.id === id) ?? PROPERTY_MISTY;
}

// ── Compatibility exports mirroring previous API ──
export const COTTAGE = PROPERTY_MISTY;
export const PRICING = PROPERTY_MISTY.pricing;
export const ROOM_TYPES: RoomType[] = [...ROOM_TYPES_MISTY, ...ROOM_TYPES_BLOSSOM];
export const FLOORS: Floor[] = FLOORS_MISTY;
export const PHOTOS: Photo[] = PHOTOS_MISTY;
export const ROOM_PHOTOS: RoomPhoto[] = ROOM_PHOTOS_MISTY;
export const GUEST_MOMENTS: GuestMoment[] = GUEST_MOMENTS_MISTY;
export const HERO_IMAGE = PROPERTY_MISTY.heroImage;
export const HERO_IMAGE_HOVER = PROPERTY_MISTY.heroImageHover;
export const PANORAMA_EMBED = PROPERTY_MISTY.panoramaEmbed;
export const PANORAMA_POSTER = PROPERTY_MISTY.panoramaPoster;
export const ROOM_PHOTO_GROUPS: RoomPhotoGroup[] = [
  "Ground Floor Rooms",
  "First Floor Rooms",
  "Master Suite",
];

export function roomTypeById(id?: string | null): RoomType {
  return ROOM_TYPES.find((t) => t.id === id) ?? ROOM_TYPES[0];
}

export function floorById(id: FloorId, propertyId?: PropertyId): Floor {
  const prop = getProperty(propertyId);
  return prop.floors.find((f) => f.id === id) ?? prop.floors[0];
}

export function floorIdForRoomType(roomTypeId?: string | null): FloorId {
  const rt = roomTypeById(roomTypeId);
  return rt.id === "gf-bedroom" || rt.id === "rb-gf-bedroom" ? "ground" : "first";
}

export function allRoomsForProperty(propertyId?: PropertyId | string | null): Room[] {
  return getProperty(propertyId).floors.flatMap((f) => f.rooms);
}

export function normalizeRoomSelections(
  selections: RoomSelectionItem[] | null | undefined,
  propertyId?: PropertyId | string | null
): RoomSelectionItem[] {
  if (!Array.isArray(selections) || selections.length === 0) return [];
  const prop = getProperty(propertyId);
  const counts = new Map<string, number>();

  for (const item of selections) {
    if (!item || typeof item.roomTypeId !== "string") continue;
    const rt = prop.roomTypes.find((r) => r.id === item.roomTypeId);
    if (!rt) continue;
    const qty = Math.max(0, Math.floor(Number(item.quantity) || 0));
    if (qty <= 0) continue;
    counts.set(rt.id, Math.min(rt.count, (counts.get(rt.id) ?? 0) + qty));
  }

  const out: RoomSelectionItem[] = [];
  let runningTotal = 0;
  for (const rt of prop.roomTypes) {
    const qty = counts.get(rt.id) ?? 0;
    if (qty <= 0) continue;
    const allowed = Math.min(qty, Math.max(0, prop.bedrooms - runningTotal));
    if (allowed > 0) {
      out.push({ roomTypeId: rt.id, quantity: allowed });
      runningTotal += allowed;
    }
  }
  return out;
}

export function resolveRoomSelections(
  selections: RoomSelectionItem[] | null | undefined,
  propertyId?: PropertyId | string | null,
  fallbackRoomTypeId?: string | null
): RoomSelectionItem[] {
  if (Array.isArray(selections)) {
    return normalizeRoomSelections(selections, propertyId);
  }
  const prop = getProperty(propertyId);
  const matched = fallbackRoomTypeId
    ? prop.roomTypes.find((r) => r.id === fallbackRoomTypeId)
    : undefined;
  const rt = matched ?? prop.roomTypes[0];
  return rt ? [{ roomTypeId: rt.id, quantity: 1 }] : [];
}

export function totalSelectedRooms(selections: RoomSelectionItem[] | null | undefined): number {
  if (!Array.isArray(selections)) return 0;
  return selections.reduce((sum, s) => sum + Math.max(0, Math.floor(Number(s?.quantity) || 0)), 0);
}

export function deriveRoomIdsFromSelections(
  selections: RoomSelectionItem[] | null | undefined,
  propertyId?: PropertyId | string | null
): string[] {
  const prop = getProperty(propertyId);
  const normalized = normalizeRoomSelections(selections, prop.id);
  const allRooms = allRoomsForProperty(prop.id);
  const ids: string[] = [];

  for (const sel of normalized) {
    const matching = allRooms.filter((r) => r.roomTypeId === sel.roomTypeId);
    for (let i = 0; i < sel.quantity && i < matching.length; i++) {
      ids.push(matching[i].id);
    }
  }
  return ids;
}

export function deriveSelectionsFromRoomIds(
  roomIds: string[] | null | undefined,
  propertyId?: PropertyId | string | null
): RoomSelectionItem[] {
  if (!Array.isArray(roomIds) || roomIds.length === 0) return [];
  const prop = getProperty(propertyId);
  const allRooms = allRoomsForProperty(prop.id);
  const seenIds = new Set<string>();
  const counts = new Map<string, number>();

  for (const rid of roomIds) {
    if (seenIds.has(rid)) continue;
    const room = allRooms.find((r) => r.id === rid);
    if (!room) continue;
    seenIds.add(rid);
    counts.set(room.roomTypeId, (counts.get(room.roomTypeId) ?? 0) + 1);
  }

  return normalizeRoomSelections(
    Array.from(counts.entries()).map(([roomTypeId, quantity]) => ({ roomTypeId, quantity })),
    prop.id
  );
}

export function formatRoomTypeSummary(
  selections: RoomSelectionItem[] | null | undefined,
  propertyId?: PropertyId | string | null
): string {
  const prop = getProperty(propertyId);
  const normalized = normalizeRoomSelections(selections, prop.id);
  if (normalized.length === 0) return `Bedroom · ${prop.shortName}`;

  const parts = normalized.map((sel) => {
    const rt = prop.roomTypes.find((r) => r.id === sel.roomTypeId);
    const label = rt?.label ?? "Bedroom";
    return sel.quantity > 1 ? `${sel.quantity} × ${label}` : label;
  });

  return `${parts.join(" + ")} · ${prop.shortName}`;
}

export function formatRoomsListText(
  selections: RoomSelectionItem[] | null | undefined,
  propertyId?: PropertyId | string | null
): string {
  const prop = getProperty(propertyId);
  const normalized = normalizeRoomSelections(selections, prop.id);
  if (normalized.length === 0) return "Private bedroom";

  return normalized
    .map((sel) => {
      const rt = prop.roomTypes.find((r) => r.id === sel.roomTypeId);
      const label = rt?.label ?? "Bedroom";
      return sel.quantity > 1 ? `${sel.quantity} × ${label}` : label;
    })
    .join(" + ");
}

export function formatRoomUnitLabel(room: Room): string {
  return `${room.label}${room.bed ? ` (${room.bed})` : ""} [${room.id}]`;
}

function containsToken(haystack: string, token: string): boolean {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?:^|[^a-z0-9-])${escaped}(?:$|[^a-z0-9-])`, "i");
  return re.test(haystack);
}

export function extractExplicitRoomIds(
  roomTypeStr?: string | null,
  specialRequests?: string | null,
  propertyId?: PropertyId | string | null
): { hardRoomIds: string[]; preferredRoomIds: string[] } {
  const prop = getProperty(propertyId);
  const allRooms = allRoomsForProperty(prop.id);
  const hardRoomIds: string[] = [];
  const preferredRoomIds: string[] = [];

  if (roomTypeStr && roomTypeStr.trim()) {
    const raw = roomTypeStr.trim();
    const lower = raw.toLowerCase();
    for (const rm of allRooms) {
      const fullWithBed = rm.bed ? `${rm.label} (${rm.bed})`.toLowerCase() : "";
      const fullWithDot = rm.bed ? `${rm.label} · ${rm.bed}`.toLowerCase() : "";
      if (
        containsToken(raw, rm.id) ||
        (fullWithBed && lower.includes(fullWithBed)) ||
        (fullWithDot && lower.includes(fullWithDot))
      ) {
        if (!hardRoomIds.includes(rm.id)) hardRoomIds.push(rm.id);
      }
    }
    // Also match unique numbered room labels like "Deluxe Double #1" or "Deluxe Garden 1"
    for (const rt of prop.roomTypes) {
      const typeRooms = allRooms.filter((r) => r.roomTypeId === rt.id);
      typeRooms.forEach((rm, idx) => {
        const numberedRe = new RegExp(
          `(?:${rt.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}|${rm.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\s*#?\\s*${idx + 1}(?:$|[^0-9])`,
          "i"
        );
        if (numberedRe.test(raw) && !hardRoomIds.includes(rm.id)) {
          hardRoomIds.push(rm.id);
        }
      });
    }
  }

  if (specialRequests && specialRequests.trim()) {
    const req = specialRequests.trim();
    const lowerReq = req.toLowerCase();
    for (const rm of allRooms) {
      const fullWithBed = rm.bed ? `${rm.label} (${rm.bed})`.toLowerCase() : "";
      if (
        containsToken(req, rm.id) ||
        (fullWithBed && lowerReq.includes(fullWithBed))
      ) {
        if (!preferredRoomIds.includes(rm.id)) preferredRoomIds.push(rm.id);
      }
    }
  }

  return { hardRoomIds, preferredRoomIds };
}

export function parseBookingRoomAllocations(
  roomTypeStr?: string | null,
  propertyId?: PropertyId | string | null
): { totalRooms: number; countsByRoomTypeId: Record<string, number> } {
  const prop = getProperty(propertyId);
  const allRooms = allRoomsForProperty(prop.id);
  const countsByRoomTypeId: Record<string, number> = {};
  if (!roomTypeStr || !roomTypeStr.trim()) {
    return { totalRooms: 1, countsByRoomTypeId };
  }

  // Strip trailing property suffix like " · Royal Misty Retreat"
  let cleaned = roomTypeStr.trim();
  const dotIdx = cleaned.lastIndexOf("·");
  if (dotIdx !== -1) {
    const suffix = cleaned.slice(dotIdx + 1).trim().toLowerCase();
    if (
      suffix.includes("misty") ||
      suffix.includes("blossom") ||
      suffix === prop.shortName.toLowerCase() ||
      suffix === prop.name.toLowerCase()
    ) {
      cleaned = cleaned.slice(0, dotIdx).trim();
    }
  }

  const segments = (cleaned.includes("+") ? cleaned.split("+") : cleaned.split(","))
    .map((s) => s.trim())
    .filter(Boolean);

  const sortedTypes = [...prop.roomTypes].sort((a, b) => b.label.length - a.label.length);
  let matchedRooms = 0;

  for (const seg of segments) {
    let qty = 1;
    let labelPart = seg;

    const leadMatch = seg.match(/^(\d+)\s*[×x*]\s*(.+)$/i);
    if (leadMatch) {
      qty = Math.max(1, parseInt(leadMatch[1], 10) || 1);
      labelPart = leadMatch[2].trim();
    } else {
      const trailMatch = seg.match(/^(.+?)\s*[×x*]\s*(\d+)$/i);
      if (trailMatch) {
        labelPart = trailMatch[1].trim();
        qty = Math.max(1, parseInt(trailMatch[2], 10) || 1);
      }
    }

    const lower = labelPart.toLowerCase();
    // 1. Check explicit physical room ID or room label+bed first (e.g. "gf-1", "Deluxe Double (Garden Sit-out) [gf-1]")
    const matchedPhysicalRoom = allRooms.find((rm) => {
      if (containsToken(labelPart, rm.id)) return true;
      const withBed = rm.bed ? `${rm.label} (${rm.bed})`.toLowerCase() : "";
      const withDot = rm.bed ? `${rm.label} · ${rm.bed}`.toLowerCase() : "";
      return (
        lower === rm.label.toLowerCase() ||
        (withBed && lower.includes(withBed)) ||
        (withDot && lower.includes(withDot))
      );
    });

    let matchedRt = matchedPhysicalRoom
      ? prop.roomTypes.find((rt) => rt.id === matchedPhysicalRoom.roomTypeId)
      : undefined;

    if (!matchedRt) {
      matchedRt =
        sortedTypes.find((rt) => rt.id.toLowerCase() === lower) ||
        sortedTypes.find((rt) => rt.label.toLowerCase() === lower) ||
        sortedTypes.find((rt) => lower.includes(rt.label.toLowerCase()));
    }

    if (!matchedRt) {
      if (lower.includes("master") || lower.includes("suite")) {
        matchedRt = prop.roomTypes.find((rt) => rt.id === "ff-master-suite");
      } else if (lower.includes("ground floor") || lower.includes("deluxe garden") || lower.includes("deluxe double")) {
        matchedRt = prop.roomTypes.find((rt) => rt.id === "gf-bedroom" || rt.id === "rb-gf-bedroom");
      } else if (lower.includes("first floor") || lower.includes("super deluxe") || lower.includes("balcony")) {
        matchedRt = prop.roomTypes.find((rt) => rt.id === "ff-balcony" || rt.id === "rb-ff-balcony");
      }
    }

    if (matchedRt) {
      countsByRoomTypeId[matchedRt.id] = (countsByRoomTypeId[matchedRt.id] ?? 0) + qty;
      matchedRooms += qty;
    }
  }

  if (matchedRooms > 0) {
    return { totalRooms: matchedRooms, countsByRoomTypeId };
  }

  // Generic fallback e.g. "2 Bedrooms" or unrecognized text
  const genericCountMatch = cleaned.match(/^(\d+)\s*(?:rooms?|bedrooms?)/i);
  const fallbackTotal = genericCountMatch ? Math.max(1, parseInt(genericCountMatch[1], 10) || 1) : 1;
  return { totalRooms: fallbackTotal, countsByRoomTypeId };
}

export interface RoomBookingAssignable {
  id?: string;
  checkIn: string;
  checkOut: string;
  roomType?: string | null;
  specialRequests?: string | null;
  createdAt?: string | Date;
}

export function allocateBookingsToPhysicalRooms<T extends RoomBookingAssignable>(
  roomBookings: T[],
  propertyId?: PropertyId | string | null
): { byRoomId: Record<string, T[]>; unmatched: T[] } {
  const prop = getProperty(propertyId);
  const allRooms = allRoomsForProperty(prop.id);
  const byRoomId: Record<string, T[]> = {};
  for (const r of allRooms) {
    byRoomId[r.id] = [];
  }
  const unmatched: T[] = [];

  const sorted = [...roomBookings].sort((a, b) => {
    const ca = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const cb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    if (ca !== cb) return ca - cb;
    const ci = a.checkIn.localeCompare(b.checkIn);
    if (ci !== 0) return ci;
    return (a.id || "").localeCompare(b.id || "");
  });

  const overlaps = (list: T[], b: T) =>
    list.some((ex) => ex.checkIn < b.checkOut && ex.checkOut > b.checkIn);

  for (const b of sorted) {
    const alloc = parseBookingRoomAllocations(b.roomType, prop.id);
    const { hardRoomIds, preferredRoomIds } = extractExplicitRoomIds(
      b.roomType,
      b.specialRequests,
      prop.id
    );
    const assigned = new Set<string>();
    const remainingByType: Record<string, number> = { ...alloc.countsByRoomTypeId };

    // 1. Hard-assigned physical rooms (e.g. unit-level OTA feeds)
    for (const rid of hardRoomIds) {
      const room = allRooms.find((r) => r.id === rid);
      if (!room || assigned.has(rid)) continue;
      byRoomId[rid].push(b);
      assigned.add(rid);
      if ((remainingByType[room.roomTypeId] ?? 0) > 0) {
        remainingByType[room.roomTypeId] -= 1;
      }
    }

    // 2. Soft room preferences (from website Room preference), only if that slot is free
    for (const rid of preferredRoomIds) {
      const room = allRooms.find((r) => r.id === rid);
      if (!room || assigned.has(rid)) continue;
      if ((remainingByType[room.roomTypeId] ?? 0) <= 0) continue;
      if (!overlaps(byRoomId[rid], b)) {
        byRoomId[rid].push(b);
        assigned.add(rid);
        remainingByType[room.roomTypeId] -= 1;
      }
    }

    // 3. Fill remaining requested room categories into free slots
    let placedAny = assigned.size > 0;
    for (const [rtId, qty] of Object.entries(remainingByType)) {
      if (qty <= 0) continue;
      const typeRooms = allRooms.filter((r) => r.roomTypeId === rtId);
      for (let i = 0; i < qty; i++) {
        let target = typeRooms.find(
          (r) => !assigned.has(r.id) && !overlaps(byRoomId[r.id], b)
        );
        if (!target) {
          target = typeRooms.find((r) => !assigned.has(r.id)) ?? typeRooms[0];
        }
        if (target) {
          if (!assigned.has(target.id)) {
            byRoomId[target.id].push(b);
            assigned.add(target.id);
          }
          placedAny = true;
        }
      }
    }

    // 4. Generic/uncategorized room bookings still occupy rooms across the property
    if (!placedAny) {
      let genericRemaining = Math.max(1, alloc.totalRooms);
      for (let i = 0; i < genericRemaining; i++) {
        const freeRoom = allRooms.find(
          (r) => !assigned.has(r.id) && !overlaps(byRoomId[r.id], b)
        );
        if (freeRoom) {
          byRoomId[freeRoom.id].push(b);
          assigned.add(freeRoom.id);
          placedAny = true;
        }
      }
      if (!placedAny) {
        unmatched.push(b);
      }
    }
  }

  return { byRoomId, unmatched };
}

export function serializeRoomSelectionsParam(
  selections: RoomSelectionItem[] | null | undefined,
  propertyId?: PropertyId | string | null
): string {
  const normalized = normalizeRoomSelections(selections, propertyId);
  return normalized.map((s) => `${s.roomTypeId}:${s.quantity}`).join(",");
}

export function parseRoomSelectionsParam(
  param: string | null | undefined,
  propertyId?: PropertyId | string | null
): RoomSelectionItem[] {
  if (!param || !param.trim()) return [];
  const items: RoomSelectionItem[] = [];
  for (const part of param.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const [rawId, rawQty] = trimmed.split(":");
    const roomTypeId = rawId?.trim();
    if (!roomTypeId) continue;
    const quantity = rawQty !== undefined ? Math.max(1, parseInt(rawQty, 10) || 1) : 1;
    items.push({ roomTypeId, quantity });
  }
  return normalizeRoomSelections(items, propertyId);
}

// ── Taxi & transfers ──
export type TaxiService = {
  id: string;
  label: string;
  detail: string;
  rate: string;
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
  propertyId?: PropertyId;
};

export const AMENITIES: Amenity[] = [
  { icon: "Mountain", label: "Mountain & tea-plantation views", note: "Open landscapes & tea estates all around — bedrooms face the valley" },
  { icon: "KeyRound", label: "Free driver accommodation", note: "With villa bookings — drivers stay comfortable" },
  { icon: "Wifi", label: "Free high-speed Wi-Fi · 40 Mbps", note: "Workation friendly with power backup" },
  { icon: "Tv", label: "Wall-mounted TV in every bedroom", note: "With room heaters & premium linen" },
  { icon: "ChefHat", label: "Home-style cook on request", note: "Nilgiris & South Indian menus" },
  { icon: "Car", label: "Free on-site parking", note: "Dedicated parking on premises" },
  { icon: "UtensilsCrossed", label: "Equipped kitchen / dining", note: "Filter coffee & tea box on us" },
  { icon: "BedDouble", label: "Comfortable bedrooms · all attached baths", note: "Premium linen & room heaters" },
  { icon: "ShowerHead", label: "Attached bathrooms · 24×7 hot water", note: "Every bedroom has its own private bathroom" },
  { icon: "FlameKindling", label: "Bonfire corner", note: "Included with full villa · on request for rooms" },
  { icon: "Telescope", label: "View decks & balconies", note: "Sunrise, sunset & valley views" },
  { icon: "Trees", label: "Tea-plantation walking trail", note: "Guided estate walk at 7 AM" },
  { icon: "Shield", label: "Clean & allergen-free hygiene", note: "Smoke-free interiors · no pets allowed" },
  { icon: "WashingMachine", label: "Housekeeping & laundry", note: "Daily light housekeeping" },
  { icon: "Music", label: "Board games & books", note: "Bluetooth speaker on request" },
  { icon: "Sparkles", label: "Caretaker on site", note: "Reception & staff available 24/7" },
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

// ── Nilgiris Vehicle E-Pass notice (single source of truth across site, emails & WhatsApp) ──
export const EPASS_INFO = {
  enabled: true,
  mandatory: true,
  lastVerified: "December 2026",
  officialUrl: "https://epass.tnega.org",
  officialDomain: "epass.tnega.org",
  headline: "Nilgiris E-Pass Mandatory (Free)",
  shortNote:
    "Outstation vehicles entering Coonoor/Ooty need a free QR e-pass (entry only). Local TN-43 cars, public buses & the toy train are exempt.",
  summary:
    "All non-local tourist vehicles (private cars, outstation cabs, vans & two-wheelers) entering the Nilgiris must carry a free QR e-pass — issued per vehicle for entry only. Avoid paid third-party sites; apply only on the official TNeGA portal.",
  exemptions:
    "Local TN-43 vehicles, government/public buses, the Nilgiri Mountain Railway (toy train), and emergency/official vehicles are exempt.",
  checkpostTips: [
    "Save an offline screenshot of the QR code before climbing the ghat road — mobile signal can be weak.",
    "Main entry checkpost for Coonoor: Kallar (Mettupalayam–Coonoor route). Other active checkposts: Kunjapanai, Masinagudi, Mel Gudalur & Geddai.",
    "Court-benchmarked peak caps (6,000 vehicles/day weekdays, 8,000 weekends) apply during heavy rushes — check live availability and apply early for long weekends & summer.",
    "If driving via Kalhatti Ghat Road (Masinagudi → Ooty uphill), select the separate route slot (restricted daily quota, 10:00 AM–4:00 PM only; downhill driving is prohibited for tourists).",
    "A separate cash Green Tax (typically ₹50–₹150 by vehicle type) and single-use plastic bans (e.g., PET bottles under 5 L) are enforced at foothill checkposts.",
  ],
} as const;

export const FAQS = [
  {
    q: "How do I reach VC Cottages?",
    a: "We're about 2.5–3 hrs (70 km) from Coimbatore International Airport, 10 minutes from Coonoor railway station, and 20 minutes from Ooty town via NH181. Both properties (VC Royal Misty Retreat and VC Royal Blossom Villa) are located on Bengal 7 Acre within 1 km of Bengal Tea Factory in Coonoor. Send us your ETA on WhatsApp and we'll meet you at the gate; station pickup is free, airport pickup can be arranged on request.",
  },
  {
    q: "Is an e-pass required to reach Coonoor and VC Cottages?",
    a: `Yes — under Madras High Court directives, all non-local tourist vehicles (cars, outstation cabs, vans & two-wheelers) entering the Nilgiris must carry a free QR e-pass from the official portal (${EPASS_INFO.officialUrl}). One pass covers the entire vehicle for entry only. ${EPASS_INFO.exemptions} Save a screenshot of the QR offline before climbing the ghat road, and keep cash handy for the separate checkpost Green Tax.`,
  },
  {
    q: "Is food included in the tariff?",
    a: "Yes — complimentary home-style breakfast is included for every booking at both retreats, whether bedroom or entire villa. Lunch and dinner can be ordered from our in-house kitchen menu. Bonfire dinners and homemade Nilgiris chocolate are also arranged on request.",
  },
  {
    q: "What is the difference between VC Royal Misty Retreat and VC Royal Blossom Villa?",
    a: "VC Royal Misty Retreat is a spacious 5-bedroom hill retreat accommodating up to 15 adults (villa tariff starts from 10 adults, additional adults at ₹500/adult per night; GF: 2 rooms, FF: 3 rooms including a Royal Master Suite), with a 360° rooftop terrace deck. VC Royal Blossom Villa is an intimate 4-bedroom sanctuary accommodating up to 16 adults (villa tariff starts from 12 adults, additional adults at ₹500/adult per night; GF: 2 step-free rooms, FF: 2 balcony rooms) set amidst lush blossom gardens within 1 km radius. Both properties can be reserved as individual bedrooms or as private entire villas with complimentary breakfast.",
  },
  {
    q: "We're driving down — can our drivers stay over?",
    a: "Yes. With entire-villa bookings your drivers get dedicated accommodation on the property free of charge. For single-bedroom bookings, driver accommodation can be arranged upon request.",
  },
  {
    q: "What is the cancellation policy?",
    a: "Free cancellation up to 24 hours before check-in — full refund, no questions asked. Cancellations within 24 hours of check-in and no-shows are non-refundable.",
  },
  {
    q: "Is the villa suitable for children, and what is your pet policy?",
    a: "Children are warmly welcomed at both villas — we provide extra bedding, high chairs, and games. To preserve a clean, allergen-free environment for all guests, pets are not permitted.",
  },
  {
    q: "Do you have good Wi-Fi for remote work?",
    a: "Yes — free fibre-backed 40 Mbps Wi-Fi with power backup that keeps the router and work spots running reliably through outages.",
  },
  {
    q: "What's the weather like, and do mobile networks work?",
    a: "Coonoor sits at ~1,850 m, so nights are pleasantly cool year-round (10–18°C) — carry a light jacket even in summer. Jio and Airtel work reliably across our properties.",
  },
] as const;

// ─── Date helpers ───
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

// ─── Pricing engine ───
export const ROOMS_TOTAL = 5;

export type QuoteRoomLine = {
  roomTypeId: string;
  label: string;
  quantity: number;
  nightRate: number;
  subtotal: number;
};

export type Quote = {
  mode: BookingMode;
  nights: number;
  roomCount?: number;
  roomBreakdown?: QuoteRoomLine[];
  nightRate: number;
  baseAmount: number;
  extraGuests: number;
  extraGuestFee: number;
  cleaningFee: number;
  serviceFee: number;
  totalAmount: number;
  advanceAmount: number;
  dueAtStay: number;
  minNightsRequired?: number;
  seasonalRulesApplied?: string[];
  hasWeekendRates?: boolean;
  hasSeasonalRates?: boolean;
};

export function minNightsFor(mode: BookingMode, propertyId?: PropertyId | string | null): number {
  const prop = getProperty(propertyId);
  return mode === "room" ? prop.minNightsRoom : prop.minNights;
}

export function maxGuestsFor(
  mode: BookingMode,
  propertyId?: PropertyId | string | null,
  roomCount: number = 1
): number {
  const prop = getProperty(propertyId);
  return mode === "room"
    ? prop.pricing.roomMaxGuests * Math.max(1, roomCount)
    : prop.pricing.villaMaxGuests;
}

export function quoteStay(
  checkIn: string,
  checkOut: string,
  guests: number,
  mode: BookingMode = "villa",
  roomTypeId?: string | null,
  propertyId: PropertyId = "ooty-royal-misty",
  customPricing?: {
    villaNight?: number;
    roomRates?: Record<string, number>;
    extraGuestFee?: number;
    extraMattressFee?: number;
    advancePercent?: number;
    villaIncludedGuests?: number;
    villaMaxGuests?: number;
    roomMaxGuests?: number;
  } | null,
  roomSelections?: RoomSelectionItem[] | null
): Quote | null {
  const prop = getProperty(propertyId);
  const nights = nightsBetween(checkIn, checkOut);
  const resolvedSelections =
    mode === "room" ? resolveRoomSelections(roomSelections, propertyId, roomTypeId) : [];
  const roomCount = mode === "room" ? totalSelectedRooms(resolvedSelections) : prop.bedrooms;
  if (mode === "room" && roomCount < 1) return null;

  const maxGuests =
    mode === "room"
      ? (customPricing?.roomMaxGuests ?? prop.pricing.roomMaxGuests) * roomCount
      : (customPricing?.villaMaxGuests ?? prop.pricing.villaMaxGuests);
  if (
    nights < minNightsFor(mode, propertyId) ||
    nights > prop.maxNights ||
    guests < 1 ||
    guests > maxGuests
  )
    return null;

  const roomRates = customPricing?.roomRates || {};
  const roomBreakdown: QuoteRoomLine[] | undefined =
    mode === "room"
      ? resolvedSelections.map((sel) => {
        const rt = prop.roomTypes.find((r) => r.id === sel.roomTypeId) ?? roomTypeById(sel.roomTypeId);
        const rate = roomRates[rt.id] ?? rt.rate;
        return {
          roomTypeId: sel.roomTypeId,
          label: rt.label,
          quantity: sel.quantity,
          nightRate: rate,
          subtotal: rate * sel.quantity * nights,
        };
      })
      : undefined;
  const nightRate =
    mode === "room"
      ? resolvedSelections.reduce((sum, sel) => {
        const rt = prop.roomTypes.find((r) => r.id === sel.roomTypeId) ?? roomTypeById(sel.roomTypeId);
        return sum + (roomRates[rt.id] ?? rt.rate) * sel.quantity;
      }, 0)
      : (customPricing?.villaNight ?? prop.pricing.villaNight);
  const baseAmount = nightRate * nights;
  const included =
    mode === "room"
      ? 2 * roomCount
      : (customPricing?.villaIncludedGuests ?? prop.pricing.villaIncludedGuests);
  const extraFeePerGuest =
    mode === "room"
      ? (customPricing?.extraMattressFee ?? prop.pricing.extraMattressFee)
      : (customPricing?.extraGuestFee ?? prop.pricing.extraGuestFee);
  const extraGuests = Math.max(0, guests - included);
  const extraGuestFee = extraGuests * extraFeePerGuest * nights;
  const totalAmount = baseAmount + extraGuestFee;
  const advPct = customPricing?.advancePercent ?? prop.pricing.advancePercent;
  const advanceAmount = Math.round(totalAmount * (advPct / 100));

  return {
    mode,
    nights,
    roomCount,
    roomBreakdown,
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
  return `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(message)}`;
}
