// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { Mukta, Yatra_One } from "next/font/google";
import "./globals.css";
import { NavBar } from "@/components/layout/NavBar";
import { Footer } from "@/components/layout/Footer";
import { AppProviders } from "@/components/providers/AppProviders";
import { ServiceWorkerRegistrar } from "@/components/pwa/ServiceWorkerRegistrar";

// Yatra One: a display face drawn from Indian hand-painted signs and
// travel posters, with Devanagari. Mukta: an Indian-made sans for
// Latin and Devanagari body text, so Hindi and English sit together.
const yatra = Yatra_One({
  variable: "--font-yatra",
  subsets: ["latin", "devanagari"],
  weight: "400",
});

const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Yatra AI — AI-Powered Tourism, Now in Lucknow",
  description:
    "Yatra AI is an AI-powered tourism platform, currently showcased in Lucknow — heritage, food, shopping, parks, and a day-wise itinerary built around how you actually want to travel.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${yatra.variable} ${mukta.variable} h-full`}>
      <body className="paper flex min-h-full flex-col antialiased">
        <AppProviders>
          <NavBar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AppProviders>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
