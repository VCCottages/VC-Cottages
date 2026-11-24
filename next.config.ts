import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
const isVercel = process.env.VERCEL === "1";

let r2Origin = "";
try {
  if (process.env.NEXT_PUBLIC_R2_URL) {
    r2Origin = new URL(process.env.NEXT_PUBLIC_R2_URL).origin;
  }
} catch {
  // Ignore invalid optional R2 URL during build
}

const cspDirectives = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https:",
  "font-src 'self' data:",
  `connect-src 'self' https://va.vercel-scripts.com https://vitals.vercel-insights.com https://*.r2.cloudflarestorage.com https://*.r2.dev${r2Origin ? ` ${r2Origin}` : ""}`,
  "frame-src 'self' https://www.openstreetmap.org https://panoraven.com https://*.panoraven.com",
  "worker-src 'self'",
  "manifest-src 'self'",
  "media-src 'self' https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  "frame-ancestors 'self'",
  ...(isVercel ? ["upgrade-insecure-requests"] : []),
];

const cspHeader = cspDirectives.join("; ");
const STATIC_IMAGE_CACHE = "public, max-age=604800, stale-while-revalidate=86400";

const nextConfig: NextConfig = {
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Security & static-asset caching headers
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Our own origin may frame us; Panoraven iframe is us framing them (unaffected).
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "Content-Security-Policy", value: cspHeader },
        ],
      },
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: STATIC_IMAGE_CACHE }],
      },
      {
        source: "/icons/:path*",
        headers: [{ key: "Cache-Control", value: STATIC_IMAGE_CACHE }],
      },
      {
        source: "/card.jpeg",
        headers: [{ key: "Cache-Control", value: STATIC_IMAGE_CACHE }],
      },
      {
        source: "/favicon.ico",
        headers: [{ key: "Cache-Control", value: STATIC_IMAGE_CACHE }],
      },
    ];
  },
};

export default nextConfig;
