// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin, Marcellus, Tiro_Devanagari_Hindi } from "next/font/google";
import "./globals.css";
import "./worlds.css";
import "./lucknow.css";
import "./passages.css";
import "./reel.css";
import "./controls.css";
import { NavBar } from "@/components/layout/NavBar";
import { Footer } from "@/components/layout/Footer";
import { SectionTabs } from "@/components/layout/SectionTabs";
import { NextSteps } from "@/components/layout/NextSteps";
import { SiteMotion } from "@/components/motion/SiteMotion";
import { Passage } from "@/components/motion/Passage";
import { Tour } from "@/features/tour/Tour";
import { Toaster } from "@/components/ui/Toasts";
import { ACTIVE_CITY } from "@/lib/theme/city-themes";
import { BottomNav } from "@/components/layout/BottomNav";
import { CookieNotice } from "@/components/layout/CookieNotice";
import { SignInModal } from "@/features/account/components/SignInModal";
import { REEL_SCRIPT } from "@/features/home/reel-script";
import { SCALLOPED_ARCH } from "@/features/home/lucknow-shapes";
import { UsageCounter } from "@/features/usage/UsageCounter";
import { AppProviders } from "@/components/providers/AppProviders";
import { ServiceWorkerRegistrar } from "@/components/pwa/ServiceWorkerRegistrar";

// Anek, by the Indian foundry Ek Type, is drawn for Indian scripts and Latin
// together, so a sentence reads as one hand in Hindi and English. Both are
// variable fonts (weight and width), one file each. Only Latin is preloaded.
const anek = Anek_Latin({
  variable: "--font-anek",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const anekHindi = Anek_Devanagari({
  variable: "--font-anek-hi",
  subsets: ["devanagari"],
  axes: ["wdth"],
  display: "swap",
  preload: false,
});

// Titles only. Marcellus follows letters cut in stone; Tiro is its Hindi match.
const marcellus = Marcellus({ variable: "--font-marcellus", weight: "400", subsets: ["latin"], display: "swap" });
const tiroHindi = Tiro_Devanagari_Hindi({ variable: "--font-tiro-hi", weight: "400", subsets: ["devanagari"], display: "swap", preload: false });

// Runs before first paint so a dark-mode visitor never sees a light flash.
const themeScript = `try{var t=localStorage.getItem("yatra-theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL("https://yatra-ai-xi.vercel.app"),
  // Each page is its own main address, so older copies of the site do not compete with it in search.
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "Yatra AI", locale: "en_IN", url: "./" },
  twitter: { card: "summary_large_image" },
  title: "Yatra AI — Your personalised AI travel companion",
  description:
    "Yatra AI is your personalised AI travel companion for India, starting with Lucknow: explore the city, pick a hotel, get a plan made for you, ride at fair prices and get help fast in an emergency.",
  applicationName: "Yatra AI",
  appleWebApp: { capable: true, title: "Yatra AI", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eff1f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1326" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-city={ACTIVE_CITY}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${anek.variable} ${anekHindi.variable} ${marcellus.variable} ${tiroHindi.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript + REEL_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] antialiased lg:pb-0">
        <svg width="0" height="0" className="absolute" aria-hidden="true">
          <clipPath id="scalloped-arch" clipPathUnits="objectBoundingBox">
            <path d={SCALLOPED_ARCH} />
          </clipPath>
        </svg>
        <AppProviders>
          <a
            href="#main"
            className="fixed left-4 top-3 z-[2000] -translate-y-24 rounded-lg bg-navy-900 px-4 py-3 font-semibold text-ivory focus:translate-y-0"
          >
            Skip to content
          </a>
          <NavBar />
          <SectionTabs />
          <SiteMotion />
          <Passage />
          <main id="main" className="flex-1">{children}</main>
          <NextSteps />
          <Footer />
          <BottomNav />
          <CookieNotice />
          <SignInModal />
          <Toaster />
          <Tour />
        </AppProviders>
        <ServiceWorkerRegistrar />
        <UsageCounter />
      </body>
    </html>
  );
}
