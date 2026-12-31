"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { MicButton } from "@/components/ui/MicButton";
import { toast } from "@/components/ui/Toasts";
import { HoldButton } from "@/components/ui/HoldButton";
import { tripPdf } from "@/lib/bot/pdf";
import { MAX_WORDS, tripText, type BotReply } from "@/lib/bot/trip";
import { SITE_URL } from "@/lib/geo/directions-url";
import { askDevice, askedTrips, type KeptTrip } from "./asked-trips";
import { TripSheet } from "./TripSheet";

const EXAMPLES = ["2 days in Varanasi, ₹4,000, weaving and street food", "3d Agra, 2d Jaipur, 1d Delhi", "Lucknow mein ek din, kebab aur chikan"];
const plain = "inline-flex min-h-12 items-center rounded-lg border-2 border-navy-900 px-5 text-lg font-semibold text-navy-900";

function savePdf({ trip, id }: KeptTrip) {
  const pdf = tripPdf(trip, id ? `${SITE_URL}/t/${id}` : SITE_URL);
  // The browser has fonts for every script, so its own "Save as PDF" takes over there.
  if (!pdf) return window.print();
  const url = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "yatranama-trip.pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** One sentence in, a whole trip out. */
export function AskBox({ first = "" }: { first?: string }) {
  const kept = useSyncExternalStore(askedTrips.subscribe, askedTrips.get, askedTrips.getServer);
  const [words, setWords] = useState(first);
  const [abroad, setAbroad] = useState(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ text: string; kind: string } | null>(null);
  const [open, setOpen] = useState(0);
  const result = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  async function ask(sentence: string) {
    if (busy || !sentence.trim()) return;
    setWords(sentence);
    setBusy(true);
    const again = said?.kind === "clarify";
    setSaid(null);
    try {
      const res = await fetch("/api/bot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ words: sentence.slice(0, MAX_WORDS), device: askDevice(), mode: abroad ? "inbound" : undefined, again }),
        signal: AbortSignal.timeout(70_000),
      });
      const reply = (await res.json()) as BotReply | { error: string };
      if ("error" in reply) setSaid({ kind: "error", text: reply.error });
      else if (reply.kind === "trip") {
        askedTrips.set([{ trip: reply.trip, id: reply.id, key: reply.key }, ...askedTrips.get()].slice(0, 5));
        setOpen(0);
        requestAnimationFrame(() => result.current?.scrollIntoView({ block: "start" }));
      } else setSaid(reply);
    } catch {
      setSaid({ kind: "error", text: navigator.onLine ? "That took too long. Try again." : "You're offline. Your last trips are still below." });
    }
    setBusy(false);
  }
  useEffect(() => {
    if (!first || started.current) return;
    started.current = true;
    void ask(first);
    // Only the sentence the page was opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first]);

  async function pay() {
    const res = await fetch("/api/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ what: "pro", device: askDevice() }) }).catch(() => null);
    const got = (await res?.json().catch(() => null)) as { url?: string; error?: string } | null;
    if (got?.url) window.location.assign(got.url);
    else setSaid({ kind: "error", text: got?.error ?? "You're offline. Nothing was taken." });
  }

  async function forget() {
    const res = await fetch("/api/bot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ forget: true, device: askDevice() }) }).catch(() => null);
    askedTrips.set([]);
    if (!res?.ok) return toast("Deleted from this phone. The copy on our side couldn't be reached, so try again in a minute.", { bad: true });
    toast("Your trips from this page are deleted");
  }

  const shown = kept[Math.min(open, kept.length - 1)];
  return (
    <>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(words); }} className="mt-8 print:hidden">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="ask-words" className="text-xl font-semibold text-navy-900">Your trip in one sentence</label>
          <MicButton label="Say your trip" onText={(t) => setWords(t.slice(0, MAX_WORDS))} className="text-navy-900" />
        </div>
          <textarea
            id="ask-words" value={words} onChange={(e) => setWords(e.target.value)} maxLength={MAX_WORDS} rows={3} placeholder="Days, city, budget, and one thing you love"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void ask(words); } }}
            className="w-full rounded-xl border-2 border-navy-900 bg-white p-4 text-xl text-ink"
          />
        <label className="flex min-h-12 cursor-pointer items-center gap-3 text-lg text-ink">
          <input type="checkbox" checked={abroad} onChange={(e) => setAbroad(e.target.checked)} className="h-6 w-6 accent-[var(--color-navy-900)]" />
          I&rsquo;m visiting India from abroad
        </label>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="submit" disabled={busy || !words.trim()} className="min-h-14 flex-1 rounded-lg bg-board px-8 text-xl font-bold text-board-ink hover:bg-saffron-400 disabled:opacity-60 sm:flex-none">
            {busy ? "Making your trip…" : "Make my trip"}
          </button>
          <button type="button" disabled={busy} onClick={() => void ask("Surprise me this weekend from Lucknow")} className={`${plain} min-h-14`}>Surprise me</button>
        </div>
        {!shown && !busy && (
          <ul aria-label="Examples" className="mt-6 divide-y divide-sandstone-200 border-y border-sandstone-200">
            {EXAMPLES.map((x) => <li key={x}><button type="button" onClick={() => void ask(x)} className="min-h-12 w-full py-2 text-left text-lg text-navy-900 underline-offset-4 hover:underline">{x}</button></li>)}
          </ul>
        )}
        <div role="status" className="empty:hidden">
          {busy && <p className="mt-4 text-lg text-ink-soft">Finding places, prices and the way between them. This takes 5 to 20 seconds.</p>}
          {said && <p className="mt-4 border-l-4 border-saffron-600 pl-4 text-lg text-navy-900">{said.text}</p>}
          {said?.kind === "pay" && <button type="button" onClick={() => void pay()} className="mt-4 min-h-12 rounded-lg bg-navy-900 px-6 text-lg font-semibold text-ivory">Pay ₹49 for one more trip</button>}
        </div>
      </form>

      {shown && (
        <div ref={result} className={`mt-12 scroll-mt-28 ${busy ? "opacity-50" : ""}`}>
          <TripSheet trip={shown.trip} />
          <div className="mt-8 flex flex-wrap gap-3 print:hidden">
            {shown.id && <Link href={`/t/${shown.id}`} className={plain}>Share and split</Link>}
            <a href={`https://wa.me/?text=${encodeURIComponent(shown.id ? `${shown.trip.title}: ${SITE_URL}/t/${shown.id}` : tripText(shown.trip, SITE_URL).slice(0, 3500))}`} target="_blank" rel="noopener noreferrer" className={plain}>Send on WhatsApp</a>
            <button type="button" onClick={() => savePdf(shown)} className={plain}>Save as PDF</button>
          </div>
          {shown.trip.level === "new" && <p className="mt-6 text-lg text-ink print:hidden">Know a good place there? <Link href="/picks/add" className="font-semibold underline underline-offset-4">Add it for the next traveller</Link>.</p>}
          <div className="mt-10 border-t border-sandstone-300 pt-5 print:hidden">
            {kept.length > 1 && (
              <ul aria-label="Your last trips">
                {kept.map((k, i) => i !== kept.indexOf(shown) && <li key={k.id ?? i}><button type="button" onClick={() => { setOpen(i); result.current?.scrollIntoView({ block: "start" }); }} className="min-h-11 text-left text-lg font-semibold text-navy-900 underline underline-offset-4">{k.trip.title}</button></li>)}
              </ul>
            )}
            <p className="mt-4 max-w-xl text-ink-soft">Trips made here are kept for up to 180 days under a random number, not your name.</p>
            <HoldButton label="Delete my trips from this page" onHeld={() => void forget()} className="mt-3 min-h-11 rounded-lg border border-sandstone-300 px-4 font-semibold text-ink-soft">Delete my data</HoldButton>
          </div>
        </div>
      )}
    </>
  );
}
