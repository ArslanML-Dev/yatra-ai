// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import Link from "next/link";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { PlaceCard } from "@/features/places/components/PlaceCard";
import { FareEstimator } from "@/features/transport/components/FareEstimator";
import { MetroCompare } from "@/features/transport/components/MetroCompare";
import { wikipediaPages } from "@/lib/ai/wikipedia";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { CheatedHelp } from "@/components/layout/CheatedHelp";
import { CultureNotes } from "@/components/culture/CultureNotes";
import { WorldHead } from "@/components/world/WorldHead";

export const metadata: Metadata = {
  title: "Getting Around Lucknow — Yatra AI",
  description: "How to reach Lucknow by air, train, bus or road, how to move around the city, and what a fair auto or cab fare is.",
};

const ARRIVE = [
  {
    icon: "plane" as IconName,
    title: "By air",
    body: "Chaudhary Charan Singh International Airport (LKO) is in Amausi, about 14 km south of Hazratganj. Direct flights connect Delhi, Mumbai, Bengaluru, Kolkata and the Gulf.",
    tips: [
      "Lucknow Metro (Red Line) starts at the airport and runs through Charbagh and Hazratganj: the cheapest and calmest way into the city.",
      "App cabs pick up from the marked zone outside arrivals. Use the official prepaid taxi counter if your phone has no data.",
      "Allow 35–60 minutes by road to Hazratganj or Gomti Nagar at rush hour.",
    ],
  },
  {
    icon: "metro" as IconName,
    title: "By train",
    body: "Most trains stop at Charbagh, where two stations stand side by side: Lucknow Charbagh (LKO) and Lucknow Junction (LJN). Some also stop at Gomti Nagar (GTNR) in the east of the city.",
    tips: [
      "Charbagh metro station is right outside: take the Red Line to Hazratganj in about 10 minutes.",
      "Ignore touts inside the station offering hotels or taxis. Book an app cab or walk to the metro.",
      "Check which station your train uses: LKO and LJN have separate entrances.",
    ],
  },
  {
    icon: "bus" as IconName,
    title: "By bus",
    body: "UPSRTC government buses arrive at Alambagh bus terminal (for Delhi, Agra, Kanpur and the west) and Kaiserbagh bus station (for routes to the north and east).",
    tips: [
      "Alambagh has its own metro station on the Red Line.",
      "AC Volvo and Janrath buses run from Delhi overnight; book on the UPSRTC website or app.",
    ],
  },
  {
    icon: "car" as IconName,
    title: "By road",
    body: "The Agra–Lucknow Expressway links Lucknow with Agra, and through the Yamuna Expressway with Delhi (roughly 6–7 hours). NH-27 brings you from Kanpur (about 90 km), and the Purvanchal Expressway from the east.",
    tips: [
      "Expressways have tolls: keep FASTag topped up.",
      "Old Lucknow's lanes are tight. Park near Rumi Darwaza or in Hazratganj's multi-level parking and walk.",
    ],
  },
];

const AROUND = [
  { icon: "metro" as IconName, title: "Metro", wiki: "Lucknow Metro", body: "One line (Red Line) from the airport through Charbagh, Hazratganj and up to Munshi Pulia. Fares about ₹10–60, clean and air-conditioned. Best for long north–south trips." },
  { icon: "auto" as IconName, title: "Auto-rickshaw", wiki: "Auto rickshaw", body: "Everywhere, for short and medium hops. Meters are rarely used: agree the price first. Shared autos on main roads cost far less." },
  { icon: "auto" as IconName, title: "E-rickshaw", wiki: "Electric rickshaw", body: "Cheap shared rides on fixed routes, perfect for the old city (Chowk, Aminabad, Imambaras). Pay per seat." },
  { icon: "car" as IconName, title: "App cabs and bike taxis", wiki: "Taxicabs of India", body: "Uber, Ola and Rapido work across the city. The app price is a good honest reference even if you then take an auto." },
  { icon: "walk" as IconName, title: "On foot", wiki: "Husainabad Clock Tower", body: "Old Lucknow is best walked: Bara Imambara, Rumi Darwaza, Chota Imambara and the clock tower are a short stroll apart." },
];

const SCAM_TIPS = [
  "Open an app cab quote first. It tells you the fair price even if you take an auto.",
  "Agree the fare before the ride starts, and confirm it is for the whole auto, not per person.",
  "Carry small notes (₹10, ₹20, ₹50). \"No change\" is the most common way to overpay.",
  "If a driver says your hotel is closed or full and offers another, say no and call the hotel.",
  "Use prepaid counters at the airport and Charbagh when you have no data.",
  "Prices are the same for everyone. If a quote feels high, walk away calmly: another auto will stop.",
];

export default async function TransportPage() {
  const provider = getPlaceProvider("lucknow");
  const [hubs, all] = await Promise.all([provider.getPlacesByCategory("lucknow", "transport"), provider.getAllPlaces("lucknow")]);
  const photos = await wikipediaPages(AROUND.map((m) => m.wiki));
  const spots = [...hubs, ...all.filter((p) => p.category !== "transport")].map((p) => ({ id: p.id, name: p.name, coordinates: p.coordinates }));

  return (
    <>
      <WorldHead world="travel" title="Arrive easy, ride fair" hi="सवारी और किराया">
        How to reach Lucknow, the best way to move around once you&rsquo;re here, and what a ride should really cost, so nobody overcharges you.
      </WorldHead>
      <div className="mx-auto max-w-5xl px-6 py-8 md:py-14">

        <div>
          <MetroCompare />
        </div>

        <section className="mt-12" aria-labelledby="arrive">
          <h2 id="arrive" className="font-display text-h3 text-navy-900">Reaching Lucknow</h2>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {ARRIVE.map((a) => (
              <article key={a.title} className="rounded-2xl border border-sandstone-200 bg-white p-5">
                <p className="flex items-center gap-3 font-display text-h4 text-navy-900">
                  <Icon name={a.icon} className="h-7 w-7 text-saffron-600" />
                  {a.title}
                </p>
                <p className="mt-3 text-ink">{a.body}</p>
                <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5 text-sm text-ink-soft">
                  {a.tips.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          {hubs.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {hubs.map((place) => (
                <PlaceCard key={place.id} place={place} />
              ))}
            </div>
          )}
        </section>

        <section className="mt-14" aria-labelledby="fares">
          <h2 id="fares" className="font-display text-h3 text-navy-900">What should my ride cost?</h2>
          <p className="mt-2 max-w-2xl text-ink-soft">Pick where you are and where you&rsquo;re going. Type what the driver asked and we&rsquo;ll tell you if it&rsquo;s fair.</p>
          <div className="mt-5">
            <FareEstimator spots={spots} />
          </div>
          <div className="mt-6 rounded-2xl bg-navy-900 p-6 text-ivory">
            <h3 className="font-display text-h4">Don&rsquo;t get overcharged</h3>
            <ul className="mt-3 grid grid-cols-1 gap-2 text-ivory/90 sm:grid-cols-2">
              {SCAM_TIPS.map((t) => (
                <li key={t} className="flex gap-2">
                  <Icon name="check" className="mt-1 h-4 w-4 text-saffron-400" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6">
            <CheatedHelp keep="Note the vehicle number, the time and what you paid. For an app cab, complain in the app first." />
          </div>
        </section>

        <section className="mt-14" aria-labelledby="around">
          <h2 id="around" className="font-display text-h3 text-navy-900">Moving around the city</h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AROUND.map((m) => (
              <div key={m.title} className="overflow-hidden rounded-2xl border border-sandstone-200 bg-white">
                {photos.get(m.wiki)?.image && (
                  // Wikipedia's free-licensed lead photo for this mode of transport.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photos.get(m.wiki)!.image} alt={m.title} loading="lazy" className="h-36 w-full object-cover" />
                )}
                <div className="p-5">
                <p className="flex items-center gap-2 font-display text-lg text-navy-900">
                  <Icon name={m.icon} className="h-6 w-6 text-saffron-600" />
                  {m.title}
                </p>
                <p className="mt-2 text-sm text-ink-soft">{m.body}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 text-ink-soft">
            Planning the metro?{" "}
            <Link href="/metro" className="font-semibold text-saffron-600 underline-offset-2 hover:underline">See every station and what&rsquo;s near it →</Link>
          </p>
        </section>
      </div>
      <CultureNotes world="travel" />
    </>
  );
}
