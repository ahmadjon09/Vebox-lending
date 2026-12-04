import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Vebox — Veb-saytlar, Telegram botlar, SaaS va o‘yinlar",
  description:
    "Namangandagi veb-raqamli studiya: saytlar, Telegram botlar, SaaS platformalar va veb-o‘yinlar.",
  robots: { index: false, follow: true },
  alternates: {
    canonical: `${SITE_URL}/uz`,
    languages: {
      uz: `${SITE_URL}/uz`,
      ru: `${SITE_URL}/ru`,
      en: `${SITE_URL}/en`,
      "x-default": `${SITE_URL}/uz`,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz">
      <head>
        <meta httpEquiv="refresh" content="0;url=/uz" />
      </head>
      <body
        style={{
          margin: 0,
          background: "#0b0d0a",
          color: "#ecefe6",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        {children}
      </body>
    </html>
  );
}
