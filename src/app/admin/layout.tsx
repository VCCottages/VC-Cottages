import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Host Dashboard · VC Cottages PWA",
  description: "VC Cottages Coonoor host reservation management, push notifications & live front desk",
  manifest: "/manifest-admin.json",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "VC Host",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#241503",
  width: "device-width",
  initialScale: 1,
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-ember selection:text-white">
      {children}
    </div>
  );
}
