import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: { absolute: "Page Not Found (404) | VC Cottages" },
  description: "The page you requested could not be found at VC Cottages Coonoor.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-screen flex-col items-center justify-center bg-[#faf7ec] px-6 text-center focus:outline-none">
      <p className="font-display text-6xl font-semibold text-[#3a2000]">404</p>
      <h1 className="mt-3 font-display text-2xl font-semibold text-[#3a2000]">
        This trail doesn&apos;t lead anywhere
      </h1>
      <p className="mt-2 max-w-sm text-sm text-[#5a4a35]">
        The page you were looking for has moved or never existed. The cottage, however,
        is exactly where it should be — up in the Coonoor mist.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#c05a2e] px-6 py-3 text-sm font-semibold text-white shadow transition hover:brightness-95"
      >
        Back to VC Cottages
      </Link>
    </main>
  );
}
