import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VC Cottages Coonoor",
    short_name: "VC Cottages",
    description: "Peaceful hill homestays in Coonoor, The Nilgiris. Direct booking with best rates guaranteed.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#171106",
    theme_color: "#171106",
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
        name: "Book Your Stay",
        short_name: "Book Stay",
        description: "Check availability and book direct",
        url: "/#booking",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Photo Gallery",
        short_name: "Gallery",
        description: "Browse photos of rooms and tea valley views",
        url: "/#gallery",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "About & Location",
        short_name: "About",
        description: "Directions, host contact & amenities in Coonoor",
        url: "/#about",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
    categories: ["travel", "lifestyle"],
  };
}
