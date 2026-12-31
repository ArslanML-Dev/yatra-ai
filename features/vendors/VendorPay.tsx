"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useState, type FormEvent } from "react";
import { QrCode } from "@/components/ui/QrCode";
import { upiPayLink } from "@/features/itinerary/trip/expense-split";

/** Pay by UPI: straight to the business, or through us when that is switched on. */
export function VendorPay({ id, name, vpa, through }: { id: string; name: string; vpa: string; through: boolean }) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState("");
  const rupees = Number(amount);
  const link = through ? null : upiPayLink(vpa, name, rupees, "Yatranama");

  async function pay(e: FormEvent) {
    e.preventDefault();
    if (!through) return;
    setBusy(true);
    setWrong("");
    const res = await fetch("/api/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ what: "vendor", id, rupees }) }).catch(() => null);
    const said = (await res?.json().catch(() => null)) as { url?: string; error?: string } | null;
    if (said?.url) return window.location.assign(said.url);
    setWrong(said?.error ?? "You seem to be offline. Nothing was taken.");
    setBusy(false);
  }
  const button = "inline-flex min-h-12 items-center rounded-xl bg-navy-900 px-6 text-lg font-semibold text-ivory disabled:opacity-60";
  return (
    <form onSubmit={(e) => void pay(e)} className="max-w-md">
      <label className="text-lg font-semibold text-navy-900">
        Amount in rupees
        <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, "").slice(0, 8))} inputMode="decimal" autoComplete="off" className="mt-1 min-h-12 w-full rounded-xl border border-sandstone-300 bg-white px-4 text-xl font-normal text-ink" />
      </label>
      <div className="mt-3">
        {through ? <button type="submit" disabled={busy || !(rupees >= 10)} className={button}>{busy ? "Opening…" : "Pay"}</button> : link && (
          <>
            <a href={link} className={`${button} md:hidden`}>Open my UPI app</a>
            <div className="hidden items-center gap-4 md:flex"><QrCode text={link} label={`Pay ${name} by UPI`} className="w-36" /><p className="text-ink-soft">Scan with any UPI app.</p></div>
          </>
        )}
      </div>
      {wrong && <p role="alert" className="mt-3 font-semibold text-red-700">{wrong}</p>}
      <p className="mt-3 text-ink-soft">
        {through ? "You pay on Razorpay's page. If the money can't reach the business, it comes back to you." : `The money goes straight to ${name}. Check the name in your UPI app before you pay.`}
      </p>
    </form>
  );
}

/** After paying, one tap from 1 to 5. */
export function RateVendor({ payment }: { payment: string }) {
  const [said, setSaid] = useState("");
  async function rate(stars: number) {
    const res = await fetch("/api/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ what: "rate", id: payment, stars }) }).catch(() => null);
    const ok = ((await res?.json().catch(() => null)) as { ok?: boolean } | null)?.ok;
    setSaid(ok ? "Shukriya. Your stars are in." : "We can take your stars once the payment has gone through. Try again in a minute.");
  }
  return (
    <div className="mt-6 border-l-4 border-saffron-600 pl-4">
      <p className="text-lg font-semibold text-navy-900">How was it?</p>
      <div className="mt-2 flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => void rate(n)} aria-label={`${n} out of 5`} className="h-12 w-12 rounded-lg border-2 border-navy-900 text-lg font-semibold text-navy-900">{n}</button>)}
      </div>
      <p role="status" className="mt-2 text-ink-soft">{said || "5 is the best."}</p>
    </div>
  );
}
