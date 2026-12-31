"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { useEffect, useState } from "react";
import { HoldButton } from "@/components/ui/HoldButton";
import { QrCode } from "@/components/ui/QrCode";
import { Skeleton } from "@/components/ui/Skeleton";
import { SITE_URL } from "@/lib/geo/directions-url";
import { kindLabel, manageLink, rupees, type VendorNumbers } from "./vendor";

const STATE = {
  new: "We haven't sent your ₹1 yet. It usually takes a day.",
  paid: "We sent ₹1 to your UPI ID. Open the link we sent to your WhatsApp to put your listing up.",
  verified: "Your listing is up.",
  expired: "Your listing expired because nobody opened the link we sent. List again any time.",
};
type Said = { mine?: VendorNumbers; error?: string; confirmed?: boolean };
const ask = async (body: object): Promise<Record<string, unknown> & { error?: string }> => {
  const res = await fetch("/api/vendors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  return (await res?.json().catch(() => null)) ?? { error: "You seem to be offline. Try again when you have signal." };
};

/** The owner's page. Its secret stays after the # in the address, so it never reaches a server log. */
export function VendorManage({ id }: { id: string }) {
  const [key, setKey] = useState<string | null>(null);
  const [said, setSaid] = useState<Said>({});
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const load = async () => {
      const hash = window.location.hash.slice(1);
      setKey(hash);
      if (!hash) return setSaid({ error: "This link is missing its last part. Copy all of it and open it again." });
      if (hash.startsWith("confirm=")) return;
      const mine = await ask({ action: "mine", id, key: hash });
      setSaid(mine.error ? { error: mine.error } : { mine: mine as unknown as VendorNumbers });
    };
    void load();
  }, [id]);

  // Tapped, not opened: WhatsApp opens links by itself to draw a preview.
  async function confirm() {
    const res = await ask({ action: "confirm", id, key: key!.slice("confirm=".length) });
    setSaid(res.error ? { error: res.error } : { confirmed: true });
  }
  async function remove() {
    const res = await ask({ action: "remove", id, key });
    setSaid({ error: res.error ?? "Your listing, photos and phone number are deleted." });
  }

  const button = "inline-flex min-h-12 items-center rounded-xl bg-navy-900 px-6 text-lg font-semibold text-ivory";
  if (said.error) return <p role="alert" className="mt-8 text-xl text-navy-900">{said.error}</p>;
  if (said.confirmed) return <div role="status" className="mt-8"><p className="text-xl text-navy-900">Your listing is up.</p><Link href={`/vendor/${id}`} className={`mt-4 ${button}`}>See it</Link></div>;
  if (key?.startsWith("confirm=")) return <div className="mt-8"><p className="max-w-xl text-xl text-navy-900">Did ₹1 from Yatranama reach your UPI ID?</p><button type="button" onClick={() => void confirm()} className={`mt-4 ${button}`}>Yes, put my listing up</button></div>;
  if (!said.mine) return <Skeleton className="mt-8 h-64 w-full rounded-xl" />;

  const v = said.mine;
  const page = `${SITE_URL}/vendor/${v.id}`;
  const numbers = [["Bookings", v.bookings], ["Received", rupees(v.revenue)], ["On its way", rupees(v.coming)], ["Stars", v.stars ? `${v.stars} from ${v.rated}` : "None yet"], ["QR scans", v.scans]] as const;
  return (
    <>
      <div className="print:hidden">
        <h2 className="mt-8 break-words text-3xl text-navy-900">{v.name}</h2>
        <p className="mt-2 text-lg text-ink">{STATE[v.state]} {v.state === "verified" && <Link href={`/vendor/${v.id}`} className="font-semibold underline underline-offset-4">See it</Link>}</p>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
          {numbers.map(([k, n]) => <div key={k} className="border-t-2 border-navy-900 pt-3"><dt className="text-ink-soft">{k}</dt><dd className="mt-1 text-3xl text-navy-900">{n}</dd></div>)}
        </dl>
        <p className="mt-4 max-w-2xl text-ink-soft">Payments made straight to your UPI ID aren&rsquo;t counted here. Through Yatranama you keep all of it for 30 days, then 97%.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className={button} onClick={() => void navigator.clipboard.writeText(manageLink(SITE_URL, v.id, key!)).then(() => setCopied(true))}>{copied ? "Copied" : "Copy my page's link"}</button>
          {v.state === "verified" && <button type="button" onClick={() => window.print()} className={button}>Print my QR poster</button>}
        </div>
      </div>
      {v.state === "verified" && (
        <section aria-label="QR poster" className="mt-10 max-w-md rounded-xl border-2 border-[#0f1730] bg-[#fff] p-8 text-center text-[#0f1730] print:mx-auto print:mt-0 print:max-w-none print:border-0">
          <p className="break-words font-display text-4xl leading-tight">{v.name}</p>
          <p className="mt-1 text-lg">{kindLabel(v.category)}, {v.city}</p>
          <QrCode text={`upi://pay?pa=${encodeURIComponent(v.vpa)}&pn=${encodeURIComponent(v.name.slice(0, 40))}&cu=INR`} label="Pay by UPI" className="mx-auto mt-5 w-64" />
          <p className="mt-2 text-xl font-semibold">Pay by UPI</p>
          <p className="break-all">{v.vpa}</p>
          <div className="mt-6 flex items-center justify-center gap-4 border-t border-[#0f1730]/30 pt-5 text-left">
            <QrCode text={`${page}?qr=1`} label="Our page on Yatranama" className="w-24 shrink-0" />
            <p>See our page and leave your stars.<br /><strong>Verified on Yatranama</strong></p>
          </div>
        </section>
      )}
      <HoldButton label="Take my listing down and delete it" onHeld={() => void remove()} className="mt-10 min-h-11 rounded-lg border border-sandstone-300 px-4 font-semibold text-ink-soft print:hidden">Delete my listing</HoldButton>
    </>
  );
}
