// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { compareRide } from "@/features/transport/lib/metro-fare";
import { AIRPORT_INDEX, CHARBAGH_INDEX } from "@/features/transport/lib/metro-tours";

const link = "font-semibold text-saffron-600 underline underline-offset-4";
const CENTRE = LUCKNOW_METRO_RED_LINE.findIndex((s) => s.name === "Hazratganj");
const E_ARRIVAL = "https://indianvisaonline.gov.in/earrival/";

/** What a visitor needs between the plane and the city, in the order it happens. */
export function AfterLanding() {
  const town = compareRide(AIRPORT_INDEX, CENTRE, true);
  const rail = compareRide(AIRPORT_INDEX, CHARBAGH_INDEX, true);
  const hall = LUCKNOW_METRO_RED_LINE[AIRPORT_INDEX];
  return (
    <ol className="mt-4 divide-y divide-sandstone-200 rounded-xl bg-white px-5">
      <li className="py-5">
        <h3 className="text-h4 text-navy-900">Before you fly, if you hold a foreign passport</h3>
        <p className="mt-1 max-w-2xl text-ink">
          Fill in the government&rsquo;s <a href={E_ARRIVAL} target="_blank" rel="noopener noreferrer" className={link}>e-Arrival card ↗</a> within 72 hours before you land in India. Nobody is authorised to charge you for it. Lucknow is on the list of e-visa airports, but check your own visa before booking.
        </p>
      </li>
      <li className="py-5">
        <h3 className="text-h4 text-navy-900">You land at Terminal 3</h3>
        <p className="mt-1 max-w-2xl text-ink">All flights, Indian and international, use Terminal 3. Terminals 1 and 2 are closed. The airport&rsquo;s code is LKO.</p>
      </li>
      <li className="py-5">
        <h3 className="text-h4 text-navy-900">Into the city</h3>
        <table className="mt-2 w-full max-w-2xl text-left text-ink">
          <thead className="text-ink-soft">
            <tr><th className="py-2 pr-3 font-semibold">To</th><th className="py-2 pr-3 font-semibold">Metro</th><th className="py-2 font-semibold">App cab</th></tr>
          </thead>
          <tbody>
            {[{ name: "Hazratganj, the centre", r: town }, { name: "Charbagh railway station", r: rail }].map(({ name, r }) => (
              <tr key={name} className="border-t border-sandstone-200 align-top">
                <th scope="row" className="py-2 pr-3 font-semibold text-navy-900">{name}</th>
                <td className="py-2 pr-3">₹{r.metro.fare}, {r.metro.minutes} min</td>
                <td className="py-2">₹{r.road.cab[0]} to ₹{r.road.cab[1]}, up to {r.road.minutes} min</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 max-w-2xl text-ink-soft">Our estimates; the cab time is for rush hour. The metro doesn&rsquo;t run late at night, so take a cab then.</p>
        <p className="mt-2 flex flex-wrap gap-x-6">
          <Link href={`/directions?from=${hall.lat},${hall.lng}&fromName=${encodeURIComponent("Lucknow airport")}`} className={`${link} flex min-h-11 items-center`}>Directions from the airport</Link>
          <Link href="/transport" className={`${link} flex min-h-11 items-center`}>Check a fare</Link>
          <Link href="/hotels" className={`${link} flex min-h-11 items-center`}>Find a hotel</Link>
        </p>
      </li>
    </ol>
  );
}
