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
  title: "Ooty Royal Mist Retreat — Stone Villa Homestay, Coonoor, Nilgiris",
  description:
    "Book Ooty Royal Mist Retreat — a family-run stone villa on Bengal 7 Acre, Coonoor, with mountain & tea-garden views, fireplaces, free Wi-Fi and homely Nilgiris food. Direct booking, best rate guaranteed.",
  keywords: [
    "Ooty homestay",
    "Coonoor villa booking",
    "Nilgiris mountain retreat",
    "tea estate stay Coonoor",
    "royal mist retreat",
  ],
  openGraph: {
    title: "Ooty Royal Mist Retreat — Stone Villa Homestay, Coonoor, Nilgiris",
    description:
      "A homely stay, peaceful vibes, relaxed moments. 4 comfortable bedrooms, mountain views, pure nature & free Wi-Fi on Bengal 7 Acre, Coonoor. Direct booking — best rate guaranteed.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#142a1d",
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
