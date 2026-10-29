import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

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
  title: "Cedarwood Haven — Cliffside Cottage Retreat, Manali",
  description:
    "Book Cedarwood Haven — a hand-built cedarwood cottage above Old Manali with valley views, a stone fireplace, bonfire lawn and chef on call. Direct booking, best rate guaranteed.",
  keywords: [
    "Manali cottage",
    "Himachal homestay",
    "mountain retreat booking",
    "Old Manali stay",
    "cedarwood cottage",
  ],
  openGraph: {
    title: "Cedarwood Haven — Cliffside Cottage Retreat, Manali",
    description:
      "A cliffside cedar retreat above the mist line. 3 bedrooms, valley views, stone hearth & bonfire lawn. Direct booking — best rate guaranteed.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#322a22",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${fraunces.variable} ${inter.variable} antialiased bg-background text-foreground`}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
