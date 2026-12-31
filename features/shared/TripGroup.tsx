"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { askedTrips } from "@/features/ask/asked-trips";
import { upiPayLink } from "@/features/itinerary/trip/expense-split";
import { shares, type SharedTrip } from "./shared";

const FIELD = "mt-1 min-h-12 w-full rounded-xl border border-sandstone-300 bg-white px-4 font-normal text-ink";
const button = "inline-flex min-h-12 items-center rounded-xl bg-navy-900 px-6 text-lg font-semibold text-ivory disabled:opacity-60";
const plain = "inline-flex min-h-12 items-center rounded-xl border-2 border-navy-900 px-5 text-lg font-semibold text-navy-900 disabled:opacity-60";
const FACES = [{ n: 3, word: "Loved it" }, { n: 2, word: "It was all right" }, { n: 1, word: "Not good" }];

/** What a group does with a trip: say yes or no, split the cost, and tell us how it went. */
export function TripGroup({ trip, link }: { trip: SharedTrip; link: string }) {
  const router = useRouter();
  const mine = useSyncExternalStore(askedTrips.subscribe, askedTrips.get, askedTrips.getServer).find((t) => t.id === trip.id)?.key;
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ at: string; text: string } | null>(null);
  const [splitting, setSplitting] = useState(false);
  const yes = trip.votes.filter((v) => v.yes).map((v) => v.name);
  const no = trip.votes.filter((v) => !v.yes).map((v) => v.name);

  async function send(at: string, body: object, thanks = "") {
    setBusy(true);
    const res = await fetch("/api/shared", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: trip.id, key: mine, ...body }) }).catch(() => null);
    const wrong = res?.ok ? "" : (((await res?.json().catch(() => null)) as { error?: string } | null)?.error ?? "You seem to be offline. Try again when you have signal.");
    setSaid({ at, text: wrong || thanks });
    setBusy(false);
    if (!wrong) router.refresh();
    return !wrong;
  }
  async function split(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (await send("split", { action: "split", split: { payee: f.payee, vpa: f.vpa, total: Number(f.total), people: f.people.split(",") } })) setSplitting(false);
  }
  const note = (at: string) => said?.at === at && said.text && <p role="status" className="mt-3 font-semibold text-navy-900">{said.text}</p>;
  const s = trip.split;

  return (
    <div className="print:hidden">
      <section aria-labelledby="coming" className="mt-12 border-t-2 border-navy-900 pt-5">
        <h2 id="coming" className="text-3xl text-navy-900">Are you coming?</h2>
        {yes.length > 0 && <p className="mt-2 break-words text-lg text-ink"><strong>Yes:</strong> {yes.join(", ")}</p>}
        {no.length > 0 && <p className="mt-1 break-words text-lg text-ink"><strong>No:</strong> {no.join(", ")}</p>}
        <label className="mt-3 block max-w-sm text-lg font-semibold text-navy-900">Your first name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="given-name" className={FIELD} />
        </label>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" disabled={busy || !name.trim()} onClick={() => void send("vote", { action: "vote", name, yes: true }, "You're in.")} className={button}>Yes, I&rsquo;m in</button>
          <button type="button" disabled={busy || !name.trim()} onClick={() => void send("vote", { action: "vote", name, yes: false }, "Saved. You can change it any time.")} className={plain}>Not this time</button>
        </div>
        {note("vote")}
      </section>

      {(s || mine) && (
        <section aria-labelledby="split" className="mt-12 border-t-2 border-navy-900 pt-5">
          <h2 id="split" className="text-3xl text-navy-900">Split the cost</h2>
          {s && !splitting && (
            <>
              <p className="mt-2 break-words text-lg text-ink">₹{s.total.toLocaleString("en-IN")} in all. Pay {s.payee} at <span translate="no" className="break-all">{s.vpa}</span>.</p>
              <ul className="mt-4 max-w-2xl divide-y divide-sandstone-200 border-y border-sandstone-200">
                {shares(s.total, s.people).map((p) => (
                  <li key={p.name} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-lg">
                    <span className="min-w-0 break-words text-navy-900">{p.name} <strong className="tabular-nums">₹{p.owes.toLocaleString("en-IN")}</strong></span>
                    {p.name === s.payee ? <span className="text-ink-soft">Paid first</span> : (
                      <span className="flex gap-3">
                        <a href={upiPayLink(s.vpa, s.payee, p.owes, trip.plan.title) ?? undefined} aria-label={`Pay ${p.name}'s share by UPI`} className={plain}>Pay</a>
                        {mine && <a href={`https://wa.me/?text=${encodeURIComponent(`${p.name}, your share of ${trip.plan.title} is ₹${p.owes}. Tap Pay next to your name: ${link}`)}`} target="_blank" rel="noopener noreferrer" className={plain}>Ask</a>}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-ink-soft">Pay opens your UPI app on a phone. Check the name there before you pay.</p>
              {mine && <button type="button" onClick={() => setSplitting(true)} className="mt-2 min-h-11 font-semibold text-navy-900 underline underline-offset-4">Change it</button>}
            </>
          )}
          {mine && (!s || splitting) && (
            <form onSubmit={(e) => void split(e)} className="mt-3 grid max-w-2xl gap-4 sm:grid-cols-2">
              <label className="font-semibold text-navy-900">Total in rupees<input name="total" required inputMode="decimal" defaultValue={s?.total ?? (trip.plan.total * Math.max(1, yes.length) || "")} className={FIELD} /></label>
              <label className="font-semibold text-navy-900">Who paid?<input name="payee" required maxLength={24} defaultValue={s?.payee} className={FIELD} /></label>
              <label className="font-semibold text-navy-900">Their UPI ID<input name="vpa" required placeholder="name@bank" autoCapitalize="none" autoComplete="off" defaultValue={s?.vpa} className={FIELD} /></label>
              <label className="font-semibold text-navy-900">Everyone, with commas<input name="people" required defaultValue={(s?.people ?? yes).join(", ")} className={FIELD} /></label>
              <div className="sm:col-span-2"><button type="submit" disabled={busy} className={button}>Split it</button></div>
            </form>
          )}
          {note("split")}
        </section>
      )}

      {mine && trip.over && (
        <section aria-labelledby="after" className="mt-12 border-t-2 border-navy-900 pt-5">
          <h2 id="after" className="text-3xl text-navy-900">How did it go?</h2>
          {trip.went === null ? (
            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" disabled={busy} onClick={() => void send("after", { action: "after", went: true })} className={button}>I went, and places were open</button>
              <button type="button" disabled={busy} onClick={() => void send("after", { action: "after", went: true, note: "Some places were closed" })} className={plain}>I went, but some were closed</button>
              <button type="button" disabled={busy} onClick={() => void send("after", { action: "after", went: false })} className={plain}>I didn&rsquo;t go</button>
            </div>
          ) : trip.went && (
            <>
              <div className="mt-3 flex flex-wrap gap-3">{FACES.map((f) => <button key={f.n} type="button" disabled={busy} onClick={() => void send("after", { action: "after", rating: f.n }, "Shukriya. Saved.")} className={plain}>{f.word}</button>)}</div>
              <form onSubmit={(e) => { e.preventDefault(); void send("after", { action: "after", note: new FormData(e.currentTarget).get("note") }, "Shukriya. Saved."); }} className="mt-4 max-w-xl">
                <label className="text-lg font-semibold text-navy-900">What should we add or remove?<input name="note" required maxLength={300} className={FIELD} /></label>
                <button type="submit" disabled={busy} className={`mt-3 ${plain}`}>Send</button>
              </form>
            </>
          )}
          {note("after")}
        </section>
      )}
    </div>
  );
}
