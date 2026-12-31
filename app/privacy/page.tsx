import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/brand/PageHead";

export const metadata: Metadata = {
  title: "Privacy Policy — Yatranama",
  description: "What Yatranama stores, why, who it is shared with and how to delete it.",
};

const UPDATED = "31 December 2026";
const CONTACT = "https://github.com/ArslanML-Dev/yatra-ai/issues";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-h4 text-navy-900">{title}</h2>
      {children}
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <PageHead title="Privacy Policy" hi="निजता">
        Last updated {UPDATED}
      </PageHead>
      <div className="mt-8 flex flex-col gap-8 text-body text-ink-soft">
        <p>
          Yatranama (yatra-ai-xi.vercel.app and the Yatranama Android app) is a personalised AI travel companion for India, built by
          ArslanML-Dev. This page explains what we collect, why, and how you stay in control. We do not sell your data and
          we do not use advertising or tracking cookies.
        </p>

        <Section title="Without an account">
          <p>
            Your trip, saved places, preferences, recent searches and emergency contacts are kept in your browser&rsquo;s
            storage on your device. Clearing this site&rsquo;s data removes them. Your travel preferences are also saved in our
            database under a random ID made by your browser, without your name or contact details.
          </p>
          <p>
            Bookings you add to a trip, such as a train PNR, stay in your browser even if you sign in. &ldquo;Walk with me&rdquo;
            uses your location on your phone only, to know when you reach a stop.
          </p>
        </Section>

        <Section title="Counting visits">
          <p>
            We keep daily totals to see whether Yatranama is useful and what breaks: how many browsers opened it, which sections
            and Yatranama places were opened, which Yatranama places were chosen from search, how often the AI was used, and how many
            errors happened. We do not record who you are, your IP address, your device or what you typed. We send the same
            counts to PostHog, an analytics service that keeps them in the EU, with a random number that lasts only until you
            close the page. It shows which pages follow each other in one visit, but not whose visit it was. Your SOS use is
            never sent there. Your browser remembers the date it was last counted. If
            it asks sites not to track you, you are not counted.
          </p>
          <p>
            To stop misuse, we count requests against a scrambled code made from your IP address. The code changes daily and
            is deleted within an hour. The address itself is not saved.
          </p>
        </Section>

        <Section title="Your feedback">
          <p>
            When you tell us whether a place&rsquo;s timings were right or a plan works for you, we save your answer, your words and
            the date. We don&rsquo;t save who you are, even if you are signed in, so please don&rsquo;t write your name or number. Only we
            read it, and it is deleted after a year.
          </p>
        </Section>

        <Section title="With an account">
          <p>
            You can sign in with Google, with an email and password, or with a username and password. If you use Google, we
            receive your name and email address from Google only to identify your account. We do not get access to your
            Gmail, contacts, files or anything else in your Google account.
          </p>
          <p>
            While you are signed in we save your trip, saved places, travel preferences, the page you were on, and your
            emergency contacts and SOS name, so you can continue on another device. Passwords are stored only as a secure
            hash. This data is stored with our database provider, Supabase.
          </p>
          <p>
            Signing in sets one cookie, used only to keep you signed in. For your security we list the devices signed in to
            your account by browser and system, such as &ldquo;Chrome on Android&rdquo;, and keep a record of logins, sign-outs and
            wrong passwords. You can see both under Your account. We do not record the IP address there. A nightly copy
            of account data is kept for seven days so we can undo mistakes.
          </p>
        </Section>

        <Section title="Places you add">
          <p>
            When you add a place to Traveller picks, everyone can see its photo, your words, its spot on the map and the day you
            added it. Your account name and email are never shown. If you want a name on it, you write one yourself. The same
            goes for reviews. Before a photo leaves your phone we remove its hidden details, such as where and when it was taken.
          </p>
          <p>
            A person checks each place before it shows. You can delete what you added at any time, and the photo, likes and
            reviews go with it. A place we don&rsquo;t accept loses its photo at once and its text after 30 days. If a photo shows
            you and you want it gone, use &ldquo;Report this place&rdquo; on its page or our{" "}
            <a href={CONTACT} className="font-semibold text-saffron-600 underline">contact page</a>.
          </p>
        </Section>

        <Section title="Hearts">
          <p>
            The heart on a place saves it for you. While you are signed in it also adds one to that place&rsquo;s count, which
            everyone can see from five up. Nobody can see that it was you. Take the heart off and the count goes down.
          </p>
        </Section>

        <Section title="Trips from one sentence, and WhatsApp">
          <p>
            A trip made on Any city is kept for up to 180 days under a scrambled code, so its link works. &ldquo;Delete my
            data&rdquo; on that page erases it sooner. If you write to us on WhatsApp, we also keep your number with the trip
            until a week after we ask how it went, and nothing else about you. Send DELETE to erase everything. Names and
            yes or no answers on a shared trip can be seen by anyone who has its link.
          </p>
        </Section>

        <Section title="Businesses and payments">
          <p>
            A business listing shows its name, UPI ID, city, hours and photos. The owner&rsquo;s phone number is used only to
            confirm the listing and is never shown. Payments through Yatranama happen on Razorpay&rsquo;s page: we keep the
            amount and Razorpay&rsquo;s reference, never a card number, UPI PIN or bank detail. Payment records stay for as
            long as tax law asks. A weekly copy of listings, places and trips is kept in the owner&rsquo;s private Google Drive.
          </p>
        </Section>

        <Section title="Location">
          <p>
            We ask for your location only when you use a feature that needs it: nearby places, directions, hotels near you
            or SOS. To draw a route, the start and end points are sent to the OpenStreetMap routing service; map tiles come
            from OpenFreeMap. What you type in the search is also looked up on Photon, an OpenStreetMap search service, by our
            server, without your location or IP address. We do not keep a history of where you have been.
          </p>
          <p>
            On the Trains page, your position is matched to the train&rsquo;s stations on your phone and is not sent anywhere.
            Looking up a train or flight sends only its number to RailRadar or adsb.lol, through our server.
          </p>
        </Section>

        <Section title="Emergency SOS">
          <p>
            When you send an SOS, your message, situation and location go to the contacts you chose, by WhatsApp, SMS or
            email. If you start live tracking, your position is stored for up to 24 hours so your contacts can follow the
            tracking link, then it is deleted.
          </p>
          <p>
            One-tap SOS is optional and only in the Android app. After you say yes, the app keeps your contacts&rsquo; names and
            numbers on your phone and uses the SMS and location permissions only while an SOS is running, to text those people
            where you are. It can&rsquo;t read your messages, and the texts go from your SIM, not through our server.
          </p>
        </Section>

        <Section title="AI features">
          <p>
            Trip requests, questions you ask about a place and searches where you tap &ldquo;Ask Yatranama&rdquo; are sent to Google Gemini to draft an answer. We do not send
            your location, contacts or account details with them. An answer is kept for up to an hour, so
            the same question asked again is quick. It is filed under a scrambled code, without your name or address.
          </p>
        </Section>

        <Section title="Microphone">
          <p>
            The microphone is on only after you tap it, and stops when you pause. While it is on, your voice goes to Google
            Gemini, which turns it into text as you speak. Google may use it to improve its services. We do not keep it.
          </p>
        </Section>

        <Section title="Your choices">
          <p>
            You can sign out at any time, which clears the saved data from that device. To delete your account and the data
            stored with it, ask us through the{" "}
            <a href={CONTACT} className="font-semibold text-saffron-600 underline">project&rsquo;s contact page</a> and we
            will delete it.
          </p>
          <p>
            We follow the purpose limitation and data minimisation principles of India&rsquo;s Digital Personal Data
            Protection Act, 2023. Yatranama is not meant for children under 13.
          </p>
        </Section>

        <Section title="Changes">
          <p>
            If this policy changes, we update this page and the date above. See also our{" "}
            <Link href="/terms" className="font-semibold text-saffron-600 underline">Terms of Service</Link>.
          </p>
        </Section>
      </div>
    </article>
  );
}
