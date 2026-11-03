import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/cottage/ThemeProvider";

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
    "Book Ooty Royal Mist Retreat — a 5-bedroom retreat on Bengal 7 Acre, Coonoor, every bedroom with its own attached bathroom. Private bedrooms from ₹3,000/night or the entire villa at ₹25,000/night with complimentary breakfast. Mountain views, bonfire evenings, free Wi-Fi. Direct booking, best rate guaranteed.",
  keywords: [
    "Ooty homestay",
    "Coonoor villa booking",
    "Nilgiris mountain retreat",
    "tea estate stay Coonoor",
    "royal mist retreat",
    "Coonoor rooms 3000",
  ],
  openGraph: {
    title: "Ooty Royal Mist Retreat — 5-Bedroom Stone Villa, Coonoor, Nilgiris",
    description:
      "A homely stay, peaceful vibes, relaxed moments. Private bedrooms from ₹3,000/night, entire villa ₹25,000/night with breakfast included. Bengal 7 Acre, Coonoor. Direct booking — best rate guaranteed.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#142a1d",
  width: "device-width",
  initialScale: 1,
};

// Sets the brand look before first paint — "royal" (logo gold) is the default,
// visitors who switch to the classic green look keep their choice on device.
const brandInit = `try{var b=localStorage.getItem("orm-brand");document.documentElement.dataset.brand=b==="classic"?"classic":"royal";}catch(e){document.documentElement.dataset.brand="royal";}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${fraunces.variable} ${inter.variable} antialiased bg-background text-foreground`}>
        <script dangerouslySetInnerHTML={{ __html: brandInit }} />
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
