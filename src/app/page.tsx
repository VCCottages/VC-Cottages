import type { Metadata } from "next";
import HomeClient from "@/components/cottage/views/HomeClient";
import { lodgingJsonLd } from "@/lib/structuredData";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: lodgingJsonLd }}
      />
      <HomeClient />
    </>
  );
}
