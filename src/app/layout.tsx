import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/cottage/ThemeProvider";
import AuthProvider from "@/components/cottage/AuthProvider";
import { Analytics } from "@vercel/analytics/next";
import { BASE_URL } from "@/lib/siteUrl";
import { FAQS } from "@/lib/cottage";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "VC Cottages — Boutique Hill Retreats & Villas, Coonoor, Nilgiris",
    template: "%s | VC Cottages Coonoor",
  },
  description:
    "5-bed & 4-bed boutique hill villas in Coonoor with valley views & home breakfast. Rooms from ₹2,500, full villas from ₹12,500. Direct booking, best rate guaranteed.",
  keywords: [
    "VC Cottages",
    "Ooty Royal Misty Retreat",
    "VC Royal Blossom Villa",
    "Ooty homestay",
    "Coonoor villa booking",
    "Nilgiris mountain retreat",
    "tea estate stay Coonoor",
    "vc cottages coonoor",
    "Coonoor rooms 2500",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "VC Cottages — Boutique Hill Retreats & Villas, Coonoor",
    description:
      "Homely stay, peaceful vibes and misty mountain views in Coonoor. Rooms from ₹2,500/night, villas from ₹12,500/night with complimentary breakfast. Book direct for best rates.",
    url: BASE_URL,
    siteName: "VC Cottages",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/card.jpeg",
        width: 1200,
        height: 630,
        alt: "VC Cottages boutique hill villas in Coonoor Nilgiris",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "VC Cottages — Boutique Hill Retreats & Villas, Coonoor",
    description:
      "Homely stay, peaceful vibes and misty mountain views in Coonoor. Rooms from ₹2,500/night, villas from ₹12,500/night.",
    images: ["/card.jpeg"],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "VC Cottages",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#171106",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

// Sets the brand look before first paint — "royal" (logo gold) is the default,
// and ensures Dark mode + Royal Gold is applied immediately on initial load.
const brandInit = `try{var b=localStorage.getItem("orm-brand");document.documentElement.dataset.brand=b==="classic"?"classic":"royal";var t=localStorage.getItem("theme");if(t==="light"){document.documentElement.classList.remove("dark");}else{document.documentElement.classList.add("dark");}}catch(e){document.documentElement.dataset.brand="royal";document.documentElement.classList.add("dark");}`;

// Structured data — helps Google show rich results (rating, rooms, location, FAQs).
const jsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["LodgingBusiness", "BedAndBreakfast"],
      "@id": `${BASE_URL}/#lodging`,
      name: "VC Cottages",
      description:
        "Boutique hill retreats & homestays in Coonoor, The Nilgiris — Ooty Royal Misty Retreat (5 bedrooms) & VC Royal Blossom Villa (4 bedrooms). Private bedrooms from ₹2,500/night or full villas from ₹12,500/night with complimentary home breakfast.",
      url: BASE_URL,
      telephone: "+91 94893 92414",
      email: "vccottageooty@gmail.com",
      priceRange: "₹2,500 – ₹25,000",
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
          occupancy: { "@type": "QuantitativeValue", maxValue: 12 },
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
    {
      "@type": "FAQPage",
      "@id": `${BASE_URL}/#faq`,
      mainEntity: FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.a,
        },
      })),
    },
  ],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark max-w-full overflow-x-clip" data-brand="royal" suppressHydrationWarning>
      <body className={`${fraunces.variable} ${inter.variable} antialiased bg-background text-foreground min-h-screen w-full max-w-full overflow-x-clip relative`}>
        <script dangerouslySetInnerHTML={{ __html: brandInit }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />
        <ThemeProvider>
          <AuthProvider>
            {children}
            <Toaster />
            <Analytics />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
