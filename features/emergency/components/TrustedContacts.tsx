"use client";

import { useState } from "react";
import { EMAIL, MAX_CONTACTS, contactsStore, whatsappLink, type TrustedContact } from "../lib/emergency-storage";
import { normalizeIndianMobile, sanitizeContactName } from "@/lib/security/input";

/**
 * Parents, siblings or friends who get your SOS by WhatsApp, SMS and, if
 * you add it, email.
 */
export function TrustedContacts({ contacts, sender }: { contacts: TrustedContact[]; sender: string }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  function add(event: React.FormEvent) {
    event.preventDefault();
    const cleanName = sanitizeContactName(name);
    const cleanPhone = normalizeIndianMobile(phone);
    const cleanEmail = email.trim();
    if (!cleanName) return setError("Add a name, like Mom or Rahul.");
    if (!cleanPhone) return setError("Enter a 10-digit Indian mobile number.");
    if (cleanEmail && !EMAIL.test(cleanEmail)) return setError("That email doesn't look right. Leave it empty if unsure.");
    if (contacts.some((c) => c.phone === cleanPhone)) return setError("That number is already saved.");
    contactsStore.set([...contacts, { name: cleanName, phone: cleanPhone, ...(cleanEmail ? { email: cleanEmail } : {}) }]);
    setName("");
    setPhone("");
    setEmail("");
    setError(null);
  }

  function inviteText(c: TrustedContact): string {
    return [
      `Hi ${c.name}, I've added you as my emergency contact on Yatra AI while I travel.`,
      "If I ever press SOS, you'll get a message with what happened, my location and a live-tracking link. Please keep WhatsApp notifications on for me.",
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
            return (
              <li key={c.phone} className="flex flex-col gap-2 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span>
                    <span className="font-semibold text-ink">{c.name}</span>
                    <span className="ml-2 text-sm text-ink-soft">+91 {c.phone}</span>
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
                <a
                  href={whatsappLink(c.phone, inviteText(c))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="self-start text-sm font-semibold text-saffron-600 underline-offset-2 hover:underline"
                >
                  Let {c.name} know on WhatsApp →
                </a>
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
