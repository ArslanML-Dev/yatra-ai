"use client";

import { useRef, useState } from "react";
import { toast } from "@/components/ui/Toasts";
import { EMAIL, MAX_CONTACTS, contactsStore, whatsappLink, type TrustedContact } from "../lib/emergency-storage";
import { normalizeIndianMobile, sanitizeContactName } from "@/lib/security/input";

type Field = "name" | "phone" | "email";

/** A labelled box with its own error under it, read out together. */
function ContactField({ field, label, value, onChange, error, ...input }: {
  field: Field;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error: { field: Field; text: string } | null;
} & Pick<React.ComponentProps<"input">, "maxLength" | "inputMode" | "autoComplete" | "placeholder">) {
  const wrong = error?.field === field;
  const id = `contact-${field}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold text-navy-900">{label}</label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={wrong || undefined}
        aria-describedby={wrong ? `${id}-error` : undefined}
        className={`min-h-12 w-full rounded-xl border bg-ivory px-4 text-ink outline-none focus:border-saffron-500 ${wrong ? "border-red-700" : "border-sandstone-300"}`}
        {...input}
      />
      {wrong && <p id={`${id}-error`} role="alert" className="mt-1 text-sm font-semibold text-red-700">{error.text}</p>}
    </div>
  );
}

/**
 * Parents, siblings or friends who get your SOS by WhatsApp, SMS and, if
 * you add it, email.
 */
export function TrustedContacts({ contacts, sender }: { contacts: TrustedContact[]; sender: string }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<{ field: Field; text: string } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const fail = (field: Field, text: string) => {
    setError({ field, text });
    form.current?.querySelector<HTMLInputElement>(`#contact-${field}`)?.focus();
  };
  function add(event: React.FormEvent) {
    event.preventDefault();
    const cleanName = sanitizeContactName(name);
    const cleanPhone = normalizeIndianMobile(phone);
    const cleanEmail = email.trim();
    if (!cleanName) return fail("name", "Add a name, like Mom or Rahul.");
    if (!cleanPhone) return fail("phone", "Enter a 10-digit Indian mobile number.");
    if (cleanEmail && !EMAIL.test(cleanEmail)) return fail("email", "That email doesn't look right. Leave it empty if unsure.");
    if (contacts.some((c) => c.phone === cleanPhone)) return fail("phone", "That number is already saved.");
    contactsStore.set([...contacts, { name: cleanName, phone: cleanPhone, ...(cleanEmail ? { email: cleanEmail } : {}) }]);
    setName("");
    setPhone("");
    setEmail("");
    setError(null);
  }

  function inviteText(c: TrustedContact): string {
    return [
      `Hi ${c.name}, I've added you as my emergency contact on Yatranama while I travel.`,
      "If I ever press SOS, you'll get a message with what happened, my location and a live-tracking link. Please keep WhatsApp notifications on for me.",
      sender ? `- ${sender}` : null,
    ]
      .filter(Boolean)
      .join("\n");
  }

  return (
    <section aria-labelledby="sos-contacts" className="rounded-2xl border border-sandstone-200 bg-white p-5">
      <h2 id="sos-contacts" className="scroll-mt-28 font-display text-h4 text-navy-900">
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
                    <a href={`tel:+91${c.phone}`} className="flex min-h-11 items-center rounded-lg bg-navy-900 px-4 text-sm font-semibold text-ivory">
                      Call
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        contactsStore.set(contacts.filter((x) => x.phone !== c.phone));
                        toast(`${c.name} removed`, { undo: () => contactsStore.set([...contactsStore.get().filter((x) => x.phone !== c.phone), c]) });
                      }}
                      aria-label={`Remove ${c.name}`}
                      className="min-h-11 rounded-lg px-3 text-sm text-ink-soft hover:text-red-700"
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
                  Let {c.name} know on WhatsApp
                </a>
              </li>
            );
          })}
        </ul>
      )}
      {contacts.length < MAX_CONTACTS && (
        <form ref={form} onSubmit={add} noValidate className="mt-4 grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
          <ContactField field="name" label="Name" value={name} onChange={setName} error={error} maxLength={40} placeholder="Mom" />
          <ContactField field="phone" label="Mobile number" value={phone} onChange={setPhone} error={error} maxLength={16} inputMode="tel" autoComplete="tel" placeholder="98765 43210" />
          <ContactField field="email" label="Email, if you like" value={email} onChange={setEmail} error={error} maxLength={120} inputMode="email" autoComplete="email" placeholder="mom@example.com" />
          <button type="submit" className="min-h-12 rounded-xl bg-saffron-500 px-5 font-semibold text-board-ink sm:mt-7">
            Add contact
          </button>
        </form>
      )}
    </section>
  );
}
