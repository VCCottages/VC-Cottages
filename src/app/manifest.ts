import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VC Cottages Host Admin",
    short_name: "VC Host",
    description: "Host Management & Reservation Dashboard for VC Cottages Coonoor",
    start_url: "/admin",
    scope: "/",
    display: "standalone",
    background_color: "#241503",
    theme_color: "#241503",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Bookings",
        short_name: "Bookings",
        description: "View and manage cottage bookings",
        url: "/admin#bookings",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Block Dates",
        short_name: "Block Dates",
        description: "Hold dates or manage availability",
        url: "/admin#calendar",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Inquiries",
        short_name: "Inquiries",
        description: "Read guest inquiries",
        url: "/admin#inquiries",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
    categories: ["business", "productivity", "travel"],
  };
}
