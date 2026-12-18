import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy — Yatra AI" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-h2 text-navy-900">Privacy</h1>
      <div className="mt-8 flex flex-col gap-5 text-body text-ink-soft">
        <p>
          Yatra AI has no accounts and sets no tracking or advertising cookies. Your trip, saved places, travel
          preferences, recent searches and emergency contacts are stored in this browser only, and you can clear them by
          clearing this site&rsquo;s data.
        </p>
        <p>
          <strong className="text-ink">Location</strong> is asked for only when you tap a button that needs it (nearby
          essentials, sharing your location in an emergency). It is used on your device to find places near you; when you
          share it, it goes only to the person you send the message to.
        </p>
        <p>
          <strong className="text-ink">Microphone</strong> is used only while you hold voice search on. Speech is turned
          into text by your browser.
        </p>
        <p>
          <strong className="text-ink">AI planning</strong> sends the words of your trip request, not your location or
          contacts, to Google Gemini to draft a plan.
        </p>
        <p>
          This follows the purpose limitation and data minimisation principles of India&rsquo;s Digital Personal Data
          Protection Act, 2023.
        </p>
      </div>
    </article>
  );
}
