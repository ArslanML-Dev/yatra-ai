import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/brand/PageHead";

export const metadata: Metadata = {
  title: "Terms of Service — Yatranama",
  description: "The terms for using Yatranama, your personalised AI travel companion.",
};

const UPDATED = "28 December 2026";
const CONTACT = "https://github.com/ArslanML-Dev/yatra-ai/issues";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-h4 text-navy-900">{title}</h2>
      {children}
    </section>
  );
}

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <PageHead title="Terms of Service" hi="शर्तें">
        Last updated {UPDATED}
      </PageHead>
      <div className="mt-8 flex flex-col gap-8 text-body text-ink-soft">
        <p>
          These terms apply to Yatranama, the website at yatra-ai-xi.vercel.app and the Yatranama Android app, built by
          ArslanML-Dev. By using Yatranama you agree to them.
        </p>

        <Section title="What Yatranama is">
          <p>
            Yatranama helps you explore a city, plan days, find a hotel area, get around at fair prices and get help in an
            emergency. It is free to use. It is a planning aid: always check opening hours, prices and safety on the spot.
          </p>
        </Section>

        <Section title="Estimates, not promises">
          <p>
            Fares, hotel price ranges, travel times, weather and AI-written plans or answers are estimates. They can be wrong
            or out of date. Bookings you make through outside sites are between you and that site.
          </p>
        </Section>

        <Section title="Emergencies">
          <p>
            SOS features help you alert your contacts and call the right service, but they depend on your phone, network and
            the services involved. Yatranama is not an emergency service. In danger, call 112.
          </p>
        </Section>

        <Section title="Your account">
          <p>
            Keep your sign-in details safe and give correct contact numbers. You are responsible for messages you send
            through the app. You can stop using Yatranama and ask us to delete your account at any time.
          </p>
        </Section>

        <Section title="Fair use">
          <p>
            Do not misuse Yatranama: no false SOS alerts, no attempts to break, overload or scrape the service, and no use
            that breaks the law.
          </p>
        </Section>

        <Section title="Places and reviews you add">
          <p>
            Add only photos you took, of places you have been to, and make sure anyone clearly seen is happy to be shown. The photo
            stays yours. You allow Yatranama to show it, resized, with your words, until you delete it. Say so if you own the place
            or work there. No fake likes or reviews, adverts, links, phone numbers or anything rude.
          </p>
          <p>
            We check places before they show and may remove any place or review. Traveller picks are travellers&rsquo; own opinions, and
            being listed is not a promise from us about safety, price or quality. Adding a place is free, and likes and reviews
            can&rsquo;t be bought.
          </p>
        </Section>

        <Section title="Businesses, payments and refunds">
          <p>
            Businesses list themselves and answer for what they sell. Yatranama is where they are listed, not the seller. When
            you pay a business straight by UPI, the deal is between you and them. When you pay through Yatranama, we send
            the money on, less 3% after the business&rsquo;s first 30 days. If it can&rsquo;t reach them, we try once more
            after a day and then refund you in full. The ₹49 for an extra trip is used up only when the trip is made; ask us if you want it back before that.
          </p>
          <p>
            To complain or ask for something to be taken down, see <Link href="/about#complaints" className="underline">About and complaints</Link>.
          </p>
        </Section>

        <Section title="Content and credits">
          <p>
            Map data &copy; OpenStreetMap contributors (ODbL). Photos come from Wikimedia Commons under their own licences,
            credited where shown.
          </p>
        </Section>

        <Section title="Copying Yatranama">
          <p>
            The Yatranama name, design, writing and code belong to ArslanML-Dev. You are welcome to share links and
            screenshots. Please don&rsquo;t copy, republish or sell the site, its code or its guide, in whole or in part,
            without written permission. Open source parts, maps and photos stay under their own licences.
          </p>
        </Section>

        <Section title="No warranty">
          <p>
            Yatranama is provided as it is, without warranties. To the extent the law allows, we are not liable for losses
            from relying on it.
          </p>
        </Section>

        <Section title="Changes and contact">
          <p>
            We may update these terms; the date above shows the latest version. These terms follow the laws of India.
            Questions: use the <a href={CONTACT} className="font-semibold text-saffron-600 underline">project&rsquo;s contact page</a>.
            How we handle your data is in the <Link href="/privacy" className="font-semibold text-saffron-600 underline">Privacy Policy</Link>.
          </p>
        </Section>
      </div>
    </article>
  );
}
