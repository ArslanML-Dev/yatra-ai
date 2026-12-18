"use client";

import { useEffect, useState } from "react";
import { EMAIL, MAX_CONTACTS, contactsStore, newTelegramCode, whatsappLink, type TrustedContact } from "../lib/emergency-storage";
import { normalizeIndianMobile, sanitizeContactName } from "@/lib/security/input";

/**
 * Parents, siblings or friends who get your SOS. Each can also link the free
 * Telegram alert bot once, so alerts reach them automatically.
 */
export function TrustedContacts({ contacts, sender }: { contacts: TrustedContact[]; sender: string }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [bot, setBot] = useState<string | null>(null);
  const [linked, setLinked] = useState<string[]>([]);

  const codes = contacts.flatMap((c) => (c.telegramCode ? [c.telegramCode] : []));
  const codesKey = codes.join(",");
  useEffect(() => {
    if (!codesKey) return;
    let cancelled = false;
    fetch("/api/sos/linked", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ codes: codesKey.split(",") }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { linked?: string[]; bot?: string | null } | null) => {
        if (cancelled || !d) return;
        setBot(d.bot ?? null);
        setLinked(d.linked ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [codesKey]);

  function add(event: React.FormEvent) {
    event.preventDefault();
    const cleanName = sanitizeContactName(name);
    const cleanPhone = normalizeIndianMobile(phone);
    const cleanEmail = email.trim();
    if (!cleanName) return setError("Add a name, like Mom or Rahul.");
    if (!cleanPhone) return setError("Enter a 10-digit Indian mobile number.");
    if (cleanEmail && !EMAIL.test(cleanEmail)) return setError("That email doesn't look right. Leave it empty if unsure.");
    if (contacts.some((c) => c.phone === cleanPhone)) return setError("That number is already saved.");
    contactsStore.set([...contacts, { name: cleanName, phone: cleanPhone, ...(cleanEmail ? { email: cleanEmail } : {}), telegramCode: newTelegramCode() }]);
    setName("");
    setPhone("");
    setEmail("");
    setError(null);
  }

  function inviteText(c: TrustedContact): string {
    const link = bot && c.telegramCode ? `https://t.me/${bot}?start=${c.telegramCode}` : null;
    return [
      `Hi ${c.name}, I've added you as my emergency contact on Yatra AI while I travel.`,
      "If I ever press SOS, you'll get my reason, location and a live-tracking link.",
      link ? `Please tap this once and press Start so alerts reach you automatically: ${link}` : null,
      sender ? `- ${sender}` : null,
    ]
      .filter(Boolean)
      .join("\n");
  }

  return (
    <section aria-labelledby="sos-contacts" className="rounded-2xl border border-sandstone-200 bg-white p-5">
      <h2 id="sos-contacts" className="font-display text-h4 text-navy-900">
        My emergency contacts
      </h2>
      <p className="mt-1 text-sm text-ink-soft">Parents, siblings or close friends. Saved on this phone, and in your account if you&rsquo;re signed in.</p>
      {contacts.length > 0 && (
        <ul className="mt-3 flex flex-col divide-y divide-sandstone-200">
          {contacts.map((c) => {
            const isLinked = Boolean(c.telegramCode && linked.includes(c.telegramCode));
            return (
              <li key={c.phone} className="flex flex-col gap-2 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span>
                    <span className="font-semibold text-ink">{c.name}</span>
                    <span className="ml-2 text-sm text-ink-soft">+91 {c.phone}</span>
                    {isLinked && <span className="ml-2 rounded-full bg-leaf-600/15 px-2 py-0.5 text-xs font-semibold text-leaf-600">Auto-alerts on</span>}
                  </span>
                  <span className="flex gap-1">
                    <a href={`tel:+91${c.phone}`} className="flex min-h-11 items-center rounded-full bg-navy-900 px-4 text-sm font-semibold text-ivory">
                      Call
                    </a>
                    <button
                      type="button"
                      onClick={() => contactsStore.set(contacts.filter((x) => x.phone !== c.phone))}
                      aria-label={`Remove ${c.name}`}
                      className="min-h-11 rounded-full px-3 text-sm text-ink-soft hover:text-red-700"
                    >
                      Remove
                    </button>
                  </span>
                </div>
                {!isLinked && (
                  <a
                    href={whatsappLink(c.phone, inviteText(c))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="self-start text-sm font-semibold text-saffron-600 underline-offset-2 hover:underline"
                  >
                    Let {c.name} know on WhatsApp{bot ? " (and switch on automatic alerts)" : ""} →
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {contacts.length < MAX_CONTACTS && (
        <form onSubmit={add} noValidate className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="sr-only" htmlFor="contact-name">Name</label>
          <input id="contact-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Name (e.g. Mom)" className="min-h-12 rounded-xl border border-sandstone-300 bg-ivory px-4 text-ink outline-none focus:border-saffron-500" />
          <label className="sr-only" htmlFor="contact-phone">Mobile number</label>
          <input id="contact-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" maxLength={16} autoComplete="tel" placeholder="Mobile number" className="min-h-12 rounded-xl border border-sandstone-300 bg-ivory px-4 text-ink outline-none focus:border-saffron-500" />
          <label className="sr-only" htmlFor="contact-email">Email (optional)</label>
          <input id="contact-email" value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" maxLength={120} autoComplete="email" placeholder="Email (optional)" className="min-h-12 rounded-xl border border-sandstone-300 bg-ivory px-4 text-ink outline-none focus:border-saffron-500" />
          <button type="submit" className="min-h-12 rounded-xl bg-saffron-600 px-5 font-semibold text-white">
            Add contact
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
