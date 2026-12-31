"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useCallback, useEffect, useState } from "react";
import { doAsFounder, readFounderBoard, type FounderBoard } from "@/features/account/lib/supabase-auth";
import { upiPayLink } from "@/features/itinerary/trip/expense-split";
import { confirmLink, confirmWords, rupees } from "@/features/vendors/vendor";
import { HoldButton } from "@/components/ui/HoldButton";
import { QrCode } from "@/components/ui/QrCode";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/Toasts";
import { SITE_URL } from "@/lib/geo/directions-url";
import { milestones } from "./milestones";

const button = "inline-flex min-h-11 items-center rounded-lg bg-navy-900 px-5 font-semibold text-ivory";
const plain = "inline-flex min-h-11 items-center rounded-lg border border-sandstone-300 px-4 font-semibold text-navy-900";
const card = "mt-4 rounded-xl border border-sandstone-200 bg-white p-4 sm:p-5";
const JOB: Record<string, string> = { vendors: "Remind businesses", questions: "Ask how trips went", token: "WhatsApp token", posts: "Write channel posts", backup: "Copy to Google Drive" };
const FACE = ["", "Not good", "All right", "Loved it"];

const secret = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))).replace(/\+/g, "-").replace(/\//g, "_");

/** The founder's own part of /dashboard: how it is going, and what waits for him. */
export function FounderDesk({ fifty }: { fifty: { id: string; name: string }[] }) {
  const [board, setBoard] = useState<FounderBoard | null | "loading">("loading");
  const [paying, setPaying] = useState("");
  const load = useCallback(() => readFounderBoard().then(setBoard), []);
  useEffect(() => {
    void load();
  }, [load]);

  async function act(what: string, id: string | number, done: string, extra?: string) {
    const said = await doAsFounder(what, String(id), extra);
    toast(said ? done : "That wasn't saved. Try again.", { bad: !said });
    await load();
    return said;
  }
  async function rupeeSent(v: FounderBoard["vendors"][number]) {
    // Opened before waiting, or the phone blocks the new window.
    const chat = window.open("", "_blank");
    const key = secret();
    const said = await act("rupee-sent", v.id, "Now send the WhatsApp message that opened.", key);
    if (said) chat?.location.replace(`https://wa.me/91${v.phone}?text=${encodeURIComponent(confirmWords(v.name, confirmLink(SITE_URL, v.id, key)))}`);
    else chat?.close();
  }

  if (board === "loading") return <Skeleton className="mt-4 h-72 w-full rounded-xl" />;
  if (!board) return <section className={card}><p className="text-ink-soft">The founder&rsquo;s numbers couldn&rsquo;t be loaded. If the new tables aren&rsquo;t in the database yet, that is why.</p></section>;

  const b = board;
  const numbers: [string, string | number][] = [["Messages", b.messages], ["People", b.people], ["Trips", b.trips], ["Places from travellers", b.picks], ["Businesses", b.vendors.filter((v) => v.state === "verified").length], ["Paid to businesses", b.vendorPaid], ["₹49 trips", b.proPaid], ["Earned", rupees(b.earned)]];
  return (
    <>
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        {numbers.map(([k, v]) => <div key={k} className="border-t-2 border-navy-900 pt-2"><dt className="text-sm text-ink-soft">{k}</dt><dd className="mt-1 font-display text-h3 text-navy-900">{typeof v === "number" ? v.toLocaleString("en-IN") : v}</dd></div>)}
      </dl>
      {(b.stuck > 0 || b.waiting > 0) && <p role="status" className="mt-4 font-semibold text-red-700">{[b.stuck > 0 && `${b.stuck} payments bounced and wait for their second try.`, b.waiting > 0 && `${b.waiting} WhatsApp trips wait for the AI.`].filter(Boolean).join(" ")}</p>}

      <section aria-labelledby="goals" className={card}>
        <h2 id="goals" className="font-display text-h4 text-navy-900">Goals</h2>
        <ol className="mt-3 flex flex-col gap-4">
          {milestones(b).map((m) => (
            <li key={m.title}>
              <div className="flex flex-wrap justify-between gap-x-4 text-ink"><span className="font-semibold">{m.title}</span><span className="tabular-nums">{m.now}</span></div>
              <div role="progressbar" aria-label={m.title} aria-valuenow={m.percent} aria-valuemin={0} aria-valuemax={100} className="mt-1 h-2 rounded-full bg-sandstone-100"><div className="h-full rounded-full bg-saffron-600" style={{ width: `${m.percent}%` }} /></div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="biz" className={card}>
        <h2 id="biz" className="font-display text-h4 text-navy-900">Businesses</h2>
        {b.vendors.length === 0 && <p className="mt-2 text-ink-soft">None have signed up yet.</p>}
        <ul className="divide-y divide-sandstone-200">
          {b.vendors.map((v) => (
            <li key={v.id} className="py-4">
              <p className="break-words text-lg font-semibold text-navy-900">{v.name}, {v.city}</p>
              <p className="break-words text-ink-soft">{v.about} <span translate="no">{v.vpa}, {v.phone}</span></p>
              <p className="mt-1 text-ink">{{ new: "Send ₹1 to this UPI ID, then their link.", paid: "Waiting for them to open their link.", verified: v.flagged ? "Flagged: money bounced twice and went back to the traveller." : "On show." }[v.state]}</p>
              {paying === v.id && <QrCode text={upiPayLink(v.vpa, v.name, 1, "Yatranama check") ?? v.vpa} label={`Pay ₹1 to ${v.name}`} className="mt-3 w-44" />}
              <div className="mt-3 flex flex-wrap gap-2">
                {v.state === "new" && <button type="button" onClick={() => setPaying(paying === v.id ? "" : v.id)} className={plain}>{paying === v.id ? "Hide the code" : "Pay ₹1"}</button>}
                {v.state !== "verified" && <button type="button" onClick={() => void rupeeSent(v)} className={button}>{v.state === "new" ? "I sent it, message them" : "Send a new link"}</button>}
                {v.flagged && <button type="button" onClick={() => void act("vendor-clear", v.id, "Flag removed")} className={plain}>Clear the flag</button>}
                <HoldButton label={`Remove ${v.name}`} onHeld={() => void act("vendor-remove", v.id, "Removed")} className="min-h-11 rounded-lg border border-red-700 px-4 font-semibold text-red-700">Remove</HoldButton>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {b.posts.length > 0 && (
        <section aria-labelledby="posts" className={card}>
          <h2 id="posts" className="font-display text-h4 text-navy-900">Channel posts to paste</h2>
          <ul className="divide-y divide-sandstone-200">
            {b.posts.map((p) => (
              <li key={p.id} className="py-4">
                <p className="font-semibold text-navy-900">{p.channel}</p>
                <p className="mt-1 break-words text-ink">{p.words}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => void navigator.clipboard.writeText(p.words).then(() => toast("Copied"))} className={button}>Copy</button>
                  <button type="button" onClick={() => void act("posted", p.id, "Marked as posted")} className={plain}>I posted it</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="fifty" className={card}>
        <h2 id="fifty" className="font-display text-h4 text-navy-900">Founder-Verified places, {b.checked.length} of {fifty.length}</h2>
        <p className="mt-1 text-ink-soft">Tick a place only after you have been there and seen that it is open. The badge shows within five minutes.</p>
        <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
          {fifty.map((p) => {
            const on = b.checked.includes(p.id);
            return (
              <li key={p.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-ink">
                  <input type="checkbox" checked={on} onChange={() => void act(on ? "uncheck" : "check", p.id, on ? "Unticked" : `${p.name} is Founder-Verified`)} className="h-6 w-6 shrink-0 accent-[var(--color-navy-900)]" /> {p.name}
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      {(b.notes.length > 0 || b.ideas.length > 0) && (
        <section aria-labelledby="said" className={card}>
          <h2 id="said" className="font-display text-h4 text-navy-900">What people said</h2>
          <ul className="divide-y divide-sandstone-200">
            {b.notes.map((n, i) => <li key={i} className="break-words py-3 text-ink"><strong>{n.title}.</strong> {n.went ? "Went." : "Didn't go."} {FACE[n.rating ?? 0]} {n.note}</li>)}
            {b.ideas.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-ink">
                <span className="min-w-0 break-words"><strong>Festival idea: {f.name}</strong>, {f.place}, {f.dates}. {f.about}</span>
                <button type="button" onClick={() => void act("idea-done", f.id, "Done")} className={plain}>Done with it</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="jobs" className={card}>
        <h2 id="jobs" className="font-display text-h4 text-navy-900">Daily jobs</h2>
        {b.jobs.length === 0 && <p className="mt-2 text-ink-soft">The first run is at 9 AM.</p>}
        <ul className="mt-2">
          {b.jobs.map((j) => <li key={j.job} className={`py-1 ${j.ok ? "text-ink" : "font-semibold text-red-700"}`}>{JOB[j.job] ?? j.job}: {j.note} ({new Date(j.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })})</li>)}
        </ul>
      </section>
    </>
  );
}
