import { BASE_URL } from "@/lib/siteUrl";
import { FAQS } from "@/lib/cottage";

/** Homepage business + website JSON-LD (no FAQPage, which belongs only on /about). */
export const lodgingJsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["LodgingBusiness", "BedAndBreakfast"],
      "@id": `${BASE_URL}/#lodging`,
      name: "VC Cottages",
      description:
        "Boutique hill retreats & homestays in Coonoor, The Nilgiris — Ooty Royal Misty Retreat (5 bedrooms) & VC Royal Blossom Villa (4 bedrooms). Private bedrooms and entire hillside villas with complimentary home breakfast.",
      url: BASE_URL,
      telephone: "+91 94893 92414",
      email: "vccottageooty@gmail.com",
      priceRange: "₹₹ - ₹₹₹",
      currenciesAccepted: "INR",
      paymentAccepted: "UPI, Cash",
      image: [
        `${BASE_URL}/card.jpeg`,
        `${BASE_URL}/images/royal-misty/exterior.webp`,
        `${BASE_URL}/images/royal-blossom/exterior.webp`,
        `${BASE_URL}/images/royal-misty/gf-living-1.webp`,
        `${BASE_URL}/images/royal-misty/bedroom-1.webp`,
      ],
      address: {
        "@type": "PostalAddress",
        streetAddress: "Bengal 7 Acre, near Bengal Tea Factory",
        addressLocality: "Coonoor",
        addressRegion: "Tamil Nadu",
        postalCode: "643101",
        addressCountry: "IN",
      },
      geo: { "@type": "GeoCoordinates", latitude: 11.342329, longitude: 76.761467 },
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: "4.88",
        reviewCount: "96",
        bestRating: "5",
        worstRating: "1",
      },
      amenityFeature: [
        { "@type": "LocationFeatureSpecification", name: "Free Wi-Fi", value: true },
        { "@type": "LocationFeatureSpecification", name: "Free parking", value: true },
        { "@type": "LocationFeatureSpecification", name: "Breakfast included", value: true },
        { "@type": "LocationFeatureSpecification", name: "Attached bathrooms", value: true },
        { "@type": "LocationFeatureSpecification", name: "Bonfire corner", value: true },
        { "@type": "LocationFeatureSpecification", name: "360 Rooftop View Deck", value: true },
        { "@type": "LocationFeatureSpecification", name: "Free Driver Accommodation with Villa Bookings", value: true },
      ],
      checkinTime: "12:00",
      checkoutTime: "11:00",
      containsPlace: [
        {
          "@type": "Accommodation",
          name: "Ooty Royal Misty Retreat",
          description:
            "5-bedroom hillside retreat with 360° rooftop terrace deck, misty valley views, and bonfire in Coonoor, Nilgiris.",
          numberOfRooms: 5,
          occupancy: { "@type": "QuantitativeValue", maxValue: 20 },
        },
        {
          "@type": "Accommodation",
          name: "VC Royal Blossom Villa",
          description:
            "4-bedroom intimate boutique villa set amidst blossom gardens and tea estates in Coonoor, Nilgiris.",
          numberOfRooms: 4,
          occupancy: { "@type": "QuantitativeValue", maxValue: 16 },
        },
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${BASE_URL}/#website`,
      url: BASE_URL,
      name: "VC Cottages",
      description: "Boutique Hill Retreats & Villas, Coonoor, The Nilgiris",
      inLanguage: "en-IN",
    },
  ],
}).replace(/</g, "\\u003c");

/** FAQPage JSON-LD rendered strictly on /about alongside the visible FAQ accordion. */
export const faqJsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "@id": `${BASE_URL}/about#faq`,
  mainEntity: FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.a,
    },
  })),
}).replace(/</g, "\\u003c");
