import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/cottage/ThemeProvider";
import AuthProvider from "@/components/cottage/AuthProvider";
import { Analytics } from "@vercel/analytics/next";
import { BASE_URL } from "@/lib/siteUrl";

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
  title: "VC Cottages — Boutique Hill Retreats & Villas, Coonoor, Nilgiris",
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

// Structured data — helps Google show rich results (rating, rooms, location).
const jsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": ["LodgingBusiness", "BedAndBreakfast"],
  name: "VC Cottages",
  description:
    "5-bedroom hill retreat in Coonoor, The Nilgiris — every bedroom with an attached bathroom. Private bedrooms from ₹3,500/night or the entire villa at ₹25,000/night with complimentary breakfast.",
  url: BASE_URL,
  image: `${BASE_URL}/card.jpeg`,
  telephone: "+91 94893 92414",
  email: "vccottageooty@gmail.com",
  priceRange: "₹3,500 – ₹25,000 per night",
  currenciesAccepted: "INR",
  paymentAccepted: "UPI, Cash, Bank Transfer",
  checkinTime: "13:00",
  checkoutTime: "11:00",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Bengal 7 Acre, near Bengal Tea Factory",
    addressLocality: "Coonoor",
    addressRegion: "Tamil Nadu",
    postalCode: "643102",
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
