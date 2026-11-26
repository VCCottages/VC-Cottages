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
  title: {
    default: "VC Cottages — Boutique Hill Retreats & Villas, Coonoor, Nilgiris",
    template: "%s | VC Cottages Coonoor",
  },
  description:
    "5-bed & 4-bed boutique hill retreats and private villas in Coonoor with valley views & home breakfast. Direct booking, best rate guaranteed.",
  keywords: [
    "VC Cottages",
    "VC Royal Misty Retreat",
    "VC Royal Blossom Villa",
    "Ooty homestay",
    "Coonoor villa booking",
    "Nilgiris mountain retreat",
    "tea estate stay Coonoor",
    "vc cottages coonoor",
    "Coonoor villas",
  ],
  openGraph: {
    title: "VC Cottages — Boutique Hill Retreats & Villas, Coonoor",
    description:
      "Homely stay, peaceful vibes and misty mountain views in Coonoor. Private bedrooms and full villas with complimentary breakfast. Book direct for best rates.",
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
      "Homely stay, peaceful vibes and misty mountain views in Coonoor. Private bedrooms and hillside villas.",
    images: ["/card.jpeg"],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "VC Cottages",
  },
  icons: {
    shortcut: [{ url: "/favicon.ico" }],
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icons/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icons/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icons/icon-144.png", sizes: "144x144", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon.svg", sizes: "any", type: "image/svg+xml" },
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark max-w-full overflow-x-clip" data-brand="royal" suppressHydrationWarning>
      <body className={`${fraunces.variable} ${inter.variable} antialiased bg-background text-foreground min-h-screen w-full max-w-full overflow-x-clip relative`}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-bark focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-cream focus:shadow-lg"
        >
          Skip to main content
        </a>
        <script dangerouslySetInnerHTML={{ __html: brandInit }} />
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
