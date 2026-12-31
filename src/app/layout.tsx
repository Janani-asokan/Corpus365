import type { Metadata, Viewport } from "next";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "./globals.css";
import { config } from "@/lib/config";
import { RevealOnScroll } from "@/components/motion/reveal-on-scroll";
import { GoogleTagManagerHead, GoogleTagManagerNoScript } from "@/components/analytics/google-tag-manager";

export const metadata: Metadata = {
  metadataBase: new URL(config.appUrl),
  title: { default: "Corpus365: the application marketplace", template: "%s · Corpus365" },
  description: "The platform where applications find their audience. Developers publish; businesses discover, compare, try and subscribe.",
  openGraph: { siteName: "Corpus365", type: "website", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#142d4e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <GoogleTagManagerHead />
      </head>
      <body className="flex min-h-dvh flex-col">
        <GoogleTagManagerNoScript />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
          Skip to content
        </a>
        {children}
        <RevealOnScroll />
      </body>
    </html>
  );
}
