"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { shrinkPhoto, toBase64 } from "@/features/picks/lib/photo";
import { isUpiId } from "@/features/itinerary/trip/expense-split";
import { VENDOR_KINDS } from "./vendor";

const FIELDS = [
  { id: "name", label: "Business name", max: 60, hint: "As people know it" },
  { id: "phone", label: "WhatsApp number", max: 10, hint: "10 digits. Only we see it", mode: "numeric" as const },
  { id: "vpa", label: "UPI ID", max: 100, hint: "name@bank. Your customers pay this" },
  { id: "city", label: "City or town", max: 40, hint: "" },
  { id: "hours", label: "Opening hours", max: 60, hint: "8 am to 9 pm, closed Tuesday" },
  { id: "about", label: "What you sell, in one line", max: 160, hint: "" },
];
const FIELD = "mt-1 min-h-12 w-full rounded-xl border border-sandstone-300 bg-white px-4 font-normal text-ink";

/** Two minutes: six fields, a kind and three photos. */
export function VendorForm() {
  const [photos, setPhotos] = useState<{ blob: Blob; url: string }[]>([]);
  const [busy, setBusy] = useState("");
  const [wrong, setWrong] = useState("");
  const [made, setMade] = useState<{ id: string; key: string } | null>(null);
  const top = useRef<HTMLDivElement>(null);

  async function choose(files: FileList | null) {
    setBusy("Getting your photos ready…");
    setWrong("");
    try {
      const next = await Promise.all([...(files ?? [])].slice(0, 3 - photos.length).map(async (f) => shrinkPhoto(f).then((blob) => ({ blob, url: URL.createObjectURL(blob) }))));
      setPhotos([...photos, ...next]);
    } catch (e) {
      setWrong((e as Error).message);
    }
    setBusy("");
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (!isUpiId(form.vpa)) return setWrong("Check the UPI ID. It looks like name@bank.");
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) return setWrong("Write the WhatsApp number as 10 digits, without +91.");
    if (photos.length !== 3) return setWrong(`Add ${3 - photos.length} more ${photos.length === 2 ? "photo" : "photos"}.`);
    setBusy("Sending…");
    setWrong("");
    const body = JSON.stringify({ action: "add", ...form, photos: await Promise.all(photos.map((p) => toBase64(p.blob))) });
    const res = await fetch("/api/vendors", { method: "POST", headers: { "Content-Type": "application/json" }, body }).catch(() => null);
    const said = (await res?.json().catch(() => null)) as { id?: string; key?: string; error?: string } | null;
    setBusy("");
    if (said?.id && said.key) {
      setMade({ id: said.id, key: said.key });
      top.current?.scrollIntoView({ block: "center" });
    } else setWrong(said?.error ?? "You seem to be offline. Try again when you have signal.");
  }

  if (made) {
    return (
      <div ref={top} role="status" className="mt-6 max-w-2xl text-lg text-ink">
        <h3 className="text-3xl text-navy-900">Shukriya. One step left.</h3>
        <p className="mt-2">We send ₹1 to your UPI ID, and a link to your WhatsApp. Open that link once the rupee reaches you, and your listing goes up.</p>
        <p className="mt-4">Your own page shows bookings, money and your QR poster. Save its link now; it is the only way in.</p>
        <Link href={`/vendor/${made.id}/manage#${made.key}`} className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-navy-900 px-6 font-semibold text-ivory">Open my page</Link>
      </div>
    );
  }
  return (
    <div ref={top}>
      <form onSubmit={(e) => void submit(e)} className="mt-6 grid max-w-3xl gap-5 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <label key={f.id} className="text-lg font-semibold text-navy-900">
            {f.label}
            <input name={f.id} required maxLength={f.max} minLength={f.id === "about" ? 10 : 2} inputMode={f.mode} autoCapitalize={f.id === "vpa" ? "none" : undefined} placeholder={f.hint} autoComplete="off" className={FIELD} />
          </label>
        ))}
        <label className="text-lg font-semibold text-navy-900">
          What is it?
          <select name="category" required defaultValue="" className={FIELD}>
            <option value="" disabled>Choose one</option>
            {VENDOR_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
          </select>
        </label>
        <div className="sm:col-span-2">
          <p className="text-lg font-semibold text-navy-900">Three photos</p>
          <div className="mt-1 grid grid-cols-3 gap-3">
            {photos.map((p, i) => (
              <button key={p.url} type="button" onClick={() => setPhotos(photos.filter((x) => x !== p))} aria-label={`Remove photo ${i + 1}`} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
                <span className="absolute bottom-1 right-1 rounded-md bg-[#0f1730] px-2 py-1 text-sm font-semibold text-[#fff]">Remove</span>
              </button>
            ))}
            {photos.length < 3 && (
              <label className="flex aspect-[4/3] cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-sandstone-300 bg-white p-2 text-center font-semibold text-navy-900 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-saffron-600">
                <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void choose(e.target.files); e.target.value = ""; }} />
                {photos.length ? "One more" : "Choose photos"}
              </label>
            )}
          </div>
        </div>
        <div className="sm:col-span-2">
          {wrong && <p role="alert" className="mb-3 font-semibold text-red-700">{wrong}</p>}
          <button type="submit" disabled={Boolean(busy)} className="min-h-14 w-full rounded-xl bg-navy-900 px-8 text-xl font-semibold text-ivory disabled:opacity-60 sm:w-auto">{busy || "List my business"}</button>
          <p className="mt-3 max-w-xl text-ink-soft">Listing is free. Your UPI ID is shown so customers can pay you. We never ask for a UPI PIN, a card number or an OTP. By listing you agree to the <Link href="/terms" className="underline">Terms</Link>.</p>
        </div>
      </form>
    </div>
  );
}
