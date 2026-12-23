// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin } from "next/font/google";
import "./globals.css";
import { NavBar } from "@/components/layout/NavBar";
import { Footer } from "@/components/layout/Footer";
import { SectionTabs } from "@/components/layout/SectionTabs";
import { NextSteps } from "@/components/layout/NextSteps";
import { SiteMotion } from "@/components/motion/SiteMotion";
import { ACTIVE_CITY } from "@/lib/theme/city-themes";
import { BottomNav } from "@/components/layout/BottomNav";
import { CookieNotice } from "@/components/layout/CookieNotice";
import { SignInModal } from "@/features/account/components/SignInModal";
import { AppProviders } from "@/components/providers/AppProviders";
import { ServiceWorkerRegistrar } from "@/components/pwa/ServiceWorkerRegistrar";

// Anek, by the Indian foundry Ek Type, is drawn for Indian scripts and Latin
// together, so a name board reads as one hand in Hindi and English. Both are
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

// Runs before first paint so a dark-mode visitor never sees a light flash.
const themeScript = `try{var t=localStorage.getItem("yatra-theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t}catch(e){}`;

export const metadata: Metadata = {
  title: "Yatra AI — Your personalised AI travel companion",
  description:
    "Yatra AI is your personalised AI travel companion for India, starting with Lucknow: explore the city, pick a hotel, get a plan made for you, ride at fair prices and get help fast in an emergency.",
  applicationName: "Yatra AI",
  appleWebApp: { capable: true, title: "Yatra AI", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#14171a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-city={ACTIVE_CITY}
      suppressHydrationWarning
      className={`${anek.variable} ${anekHindi.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] antialiased lg:pb-0">
        <AppProviders>
          <NavBar />
          <SectionTabs />
          <SiteMotion />
          <main id="main" className="flex-1">{children}</main>
          <NextSteps />
          <Footer />
          <BottomNav />
          <CookieNotice />
          <SignInModal />
        </AppProviders>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
